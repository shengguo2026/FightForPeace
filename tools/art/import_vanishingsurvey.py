#!/usr/bin/env python3
"""M37a: imports the eleven approved *Vanishing Survey* Part A anchor sheets for the Phase A
scale check (lessons W2 and AD1; M37a plan, "Phase A scale check on the anchors"). M37a puts
none of them into play; M37b to M37d import the rest of each character's sheets with the
scale fixed here.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_vanishingsurvey.py ../pictures/FightForPeace [--lineup=docs/art/m37a-lineup.png]

What it does (codex_prompts_vanishing_survey.md Part A, the approved "Use" files of
APPROVED_VARIANTS.md):
  * Ivo Serrin idle (`enemy.ivo.sheet.idle`), fitted from cell 0 to 1.0 x Mountain's idle
    (296 px; slim, medium height).
  * The six ring roles' idles (`enemy.<kit>.sheet.idle` for decoycarrier, salvbrawler,
    hookrunner, eqguard, caserigger, forger) at 1.0 (296 px) from cell 0. The Hook Runner's
    cell 3 stands 12 px off the ground on purpose (his hop): it is never the fit cell.
  * Mountain's Surveyor's Tripod, Salvage Pry Bar and inspection sheets
    (`hero.mountain.s3.sheet.tripod`, the approved v2, `.prybar`, `.inspect`) at the scale of his
    Stage 3 idle; each upright cell must read 1.0 +/- 3 % of the idle (printed).
  * The cable car (`vehicle.vs-cart.move`, 2 x 2 cells of 768 x 512, at 75 %), fitted by the car
    body's width (the cable and hanger above it run the whole cell) to 1.4 adult heights
    (414 px), which puts the railing at an adult's hip (VS-20: a hero shows from the waist up).

--lineup writes the cast line-up picture at draw scale (Mountain, his Tripod, Pry Bar and
inspection poses, Ivo, the six roles, the cable car; a 296 px guide line and a hip line).

--m37b imports the Part B sheets M37b puts into play (M37b plan, "Art"):
  * the Surveyor's Tripod, its walk, the Salvage Pry Bar, its walk and the inspection sheet for
    all eleven looks (`hero.<id>[.s3].sheet.tripod|tripod-walk|prybar|prybar-walk|inspect`; the
    approved `_v2` file where there is one) at their outfit idle's scale, refitted only when an
    upright cell reads beyond 1.0 +/- 3 % of the idle;
  * the Decoy Carrier's carry, carry walk, long walk, hit, walk and flee
    (`enemy.decoycarrier.sheet.*`) at its idle's scale;
  * the cases on five 3 x 2 sheets (CASE_SHEETS, CASE_CELLS): the five genuine cases and the
    closed recovery tag cut out of the opaque model sheet PROP-VS-CASES (keyed by Claude), their
    wear (PROP-VS-CASES-WEAR-A/B, with the Recovery Bay), the twelve decoys (PROP-VS-DECOYS-A/B),
    every case fitted to its drawn width (CASE_WIDE: Sensor A 100 px, a third of an adult as in
    the Decoy Carrier's hands; the Archive 195 px as across the carrier);
  * the tools cut out of PROP-VS-TOOLS (`prop.vs-tools`: 0 tripod lying, 1 pry bar, 2 worn pry
    bar, 3 ring tool crate, 4 worn tripod), the provisions (`prop.vs-food`) and the yard props
    (`prop.vs-yard`: the light shutter).

--lineup with --m37b writes the M37b line-up (docs/art/m37b-lineup.png).

--m37c imports the Part C sheets M37c puts into play (M37c plan, "Art and scale check"):
  * the five ring roles' attack, hit, walk, flee and job sheets (`enemy.<kit>.sheet.*`: the Hook
    Runner's MACHINE, the Equipment Guard's GUARD, the Case Rigger's HARNESS and HAUL-WALK, the
    Manifest Forger's SLEEVE) and Ivo's fourteen (`enemy.ivo.sheet.*`, the approved `_v2` walks)
    at their idle's scale;
  * Pan Yue (`npc.vs-pan.walk|carry|carry-walk|guide`) with her walk fitted to 296 px, and the
    six market people (`npc.vs-market.stalls|alarm`, `npc.vs-market.<who>-walk`) with the stall
    sheet's vendor fitted to 0.95 x 296 px;
  * the cable car's states at the cable car's scale (`vehicle.vs-cart.states`), the jib crane
    (`vehicle.vs-crane`, 2.1 adults tall) and the emergency lift (`vehicle.vs-lift`, 1.3 adults),
    2 x 2 cells; the cableway, market and breakable props (`prop.vs-cableway|market|break-a|
    break-b`) and the effects (`vfx.vs.sheet`).

--lineup with --m37c writes the M37c line-up (docs/art/m37c-lineup.png).

Other manifest entries are kept. Record fixes in size_fixes.py (applied last). Requires Pillow.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import size_fixes  # noqa: E402
import import_art  # noqa: E402  (3 x 2 sheet conversion)
import import_stage2  # noqa: E402  (2 x 2 grids, provenance)
from import_medicineroad import MOUNTAIN_IDLE, drawn, fit, height, stand_height  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "apps/game/public"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"

CAR_WIDE = round(1.4 * MOUNTAIN_IDLE)
HIP = round(0.5 * MOUNTAIN_IDLE)

# (manifest key, source path in the pictures repository, cell for the fit, target px drawn).
STANDING = [
    ("enemy.ivo.sheet.idle", "enemies/ivo/ENM-IVO-IDLE.png", 0, MOUNTAIN_IDLE),
    ("enemy.decoycarrier.sheet.idle", "enemies/decoycarrier/ENM-DECOYCAR-IDLE.png", 0, MOUNTAIN_IDLE),
    ("enemy.salvbrawler.sheet.idle", "enemies/salvbrawler/ENM-SALVBRWL-IDLE.png", 0, MOUNTAIN_IDLE),
    ("enemy.hookrunner.sheet.idle", "enemies/hookrunner/ENM-HOOKRUN-IDLE.png", 0, MOUNTAIN_IDLE),
    ("enemy.eqguard.sheet.idle", "enemies/eqguard/ENM-EQGUARD-IDLE.png", 0, MOUNTAIN_IDLE),
    ("enemy.caserigger.sheet.idle", "enemies/caserigger/ENM-RIGGER-IDLE.png", 0, MOUNTAIN_IDLE),
    ("enemy.forger.sheet.idle", "enemies/forger/ENM-FORGER-IDLE.png", 0, MOUNTAIN_IDLE),
]
IDLE = "hero.mountain.s3.sheet.idle"
# (manifest key, source, output name, upright cells checked against the idle).
TOOLS = [
    ("hero.mountain.s3.sheet.tripod", "heroes/mountain/HERO-MTN-TRIPOD_v2.png", "mountain-s3-tripod", [1, 2]),
    ("hero.mountain.s3.sheet.prybar", "heroes/mountain/HERO-MTN-PRYBAR.png", "mountain-s3-prybar", [1, 2, 5]),
    ("hero.mountain.s3.sheet.inspect", "heroes/mountain/HERO-MTN-INSPECT.png", "mountain-s3-inspect", [4, 5]),
]
CART = ("vehicle.vs-cart.move", "vehicles/VEH-VS-CART-MOVE.png", "vs-cart-move")


def name_of(key: str) -> str:
    return key.replace("enemy.", "").replace(".sheet.", "-").replace(".", "-")


def body_width(entry: dict) -> int:
    """The widest car body over the cells: opaque columns below the hanger (the lower 45 % of
    each cell), so the cable that runs the whole cell is not counted."""
    s = entry["sheet"]
    img = Image.open(PUBLIC / entry["url"]).convert("RGBA")
    cw, ch = s.get("w", s["cell"]), s["cell"]
    widest = 0
    for i in range(s["cols"] * s["rows"]):
        col, row = i % s["cols"], i // s["cols"]
        box = img.crop((col * cw, row * ch + int(ch * 0.55), (col + 1) * cw, (row + 1) * ch)).getchannel("A")
        bb = box.point(lambda v: 255 if v >= import_art.ALPHA_MIN else 0).getbbox()
        if bb:
            widest = max(widest, bb[2] - bb[0])
    return widest


def import_anchors(base: Path, assets: dict) -> list[str]:
    prov = import_stage2.provenance
    missing: list[str] = []
    for key, rel, cell, target in STANDING:
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_art.convert(base / rel, name_of(key))
        e["sheet"]["scale"] = fit(e, cell, target)
        print(f"{key}: cell {cell} {height(e, cell)} px, scale {e['sheet']['scale']} (target {target} px)")
        assets[key] = prov(e, rel)
    idle = stand_height(assets, IDLE)
    scale = assets[IDLE]["sheet"].get("scale", 1)
    for key, rel, name, cells in TOOLS:
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_art.convert(base / rel, name)
        e["sheet"]["scale"] = scale
        ratios = ", ".join(f"cell {c} {height(e, c) * scale / idle:.3f}" for c in cells)
        print(f"{key}: at the idle's scale {scale}: {ratios} x idle ({idle:.0f} px)")
        assets[key] = prov(e, rel, tool="Google Flow" if "_v2" in rel else "Codex image generation")
    key, rel, name = CART
    if (base / rel).exists():
        e = import_stage2.grid_sheet(base / rel, name, 2, 2, False)
        wide = body_width(e)
        e["sheet"]["scale"] = round(CAR_WIDE / wide, 3)
        cells = [c for c in e["sheet"]["cells"] if c]
        tall = max(c["foot"] - c["y0"] for c in cells)
        print(f"{key}: body {wide} px -> {CAR_WIDE} px, scale {e['sheet']['scale']} ({round(tall * e['sheet']['scale'])} px with the hanger)")
        assets[key] = prov(e, rel, edits="75 %")
    else:
        missing.append(rel)
    return missing


def car_body(assets: dict, key: str) -> Image.Image:
    """Cell 0 of the cable car at draw scale, the hanger and cable cut off (the lower 45 %)."""
    e = assets[key]
    s = e["sheet"]
    img = Image.open(PUBLIC / e["url"]).convert("RGBA")
    cw, ch = s.get("w", s["cell"]), s["cell"]
    part = img.crop((0, int(ch * 0.55), cw, ch))
    part = part.crop(part.getbbox())
    k = s.get("scale", 1)
    return part.resize((round(part.width * k), round(part.height * k)), Image.Resampling.LANCZOS)


def lineup(assets: dict, out: Path) -> None:
    figs: list[tuple[str, Image.Image]] = [("Mountain", drawn(assets, IDLE))]
    for key, _, _, cells in TOOLS:
        for c in cells:
            figs.append((f"{key.split('.')[-1]} {c}", drawn(assets, key, c)))
    for key, *_ in STANDING:
        figs.append((key.split(".")[1], drawn(assets, key)))
    car = car_body(assets, CART[0])
    pad = 24
    floor_y = 40 + max(f.height for _, f in figs)
    w = sum(f.width for _, f in figs) + car.width + pad * (len(figs) + 2) + MOUNTAIN_IDLE // 2
    h = floor_y + 60
    img = Image.new("RGB", (w, h), (236, 232, 222))
    d = ImageDraw.Draw(img)
    d.line([(0, floor_y), (w, floor_y)], fill=(90, 90, 90), width=2)
    d.line([(0, floor_y - MOUNTAIN_IDLE), (w, floor_y - MOUNTAIN_IDLE)], fill=(200, 80, 60), width=1)
    d.text((6, floor_y - MOUNTAIN_IDLE - 14), "296 px (Mountain idle)", fill=(200, 80, 60))
    d.line([(0, floor_y - HIP), (w, floor_y - HIP)], fill=(80, 120, 200), width=1)
    d.text((6, floor_y - HIP - 14), "hip", fill=(80, 120, 200))
    x = pad
    for n, f in figs:
        img.paste(f, (x, floor_y - f.height), f)
        d.text((x, floor_y + 8), f"{n} {f.height}px", fill=(30, 30, 30))
        x += f.width + pad
    # The cable car with Mountain standing in it (VS-20): his idle behind the car, both on the floor.
    man = drawn(assets, IDLE)
    img.paste(man, (x + (car.width - man.width) // 2, floor_y - man.height), man)
    img.paste(car, (x, floor_y - car.height), car)
    d.text((x, floor_y + 8), f"cable car {car.width}px wide, {car.height}px tall", fill=(30, 30, 30))
    img.save(out)
    print(f"line-up: {out} ({w}x{h})")


# --- M37b ----------------------------------------------------------------------------------------

from import_medicineroad import B2_HEROES  # noqa: E402

M37B_SHEETS = [("tripod", "TRIPOD", 1), ("tripod-walk", "TRIPOD-WALK", 0), ("prybar", "PRYBAR", 1), ("prybar-walk", "PRYBAR-WALK", 0), ("inspect", "INSPECT", 4)]
DECOYCAR = [("carry", "CARRY", 2), ("carry-walk", "CARRY-WALK", 0), ("long-walk", "LONG-WALK", 0), ("hit", "HIT", 0), ("walk", "WALK", 0), ("flee", "FLEE", 0)]
# Sensor A drawn 100 px wide (ENM-DECOYCAR-CARRY cell 3: the case on the floor is about a third
# of the carrier's height); every case sheet is scaled from its own Sensor A (or Archive) cell.
SENSOR_WIDE = 100
ARCHIVE_WIDE = 262
# PROP-VS-CASES boxes (full size): Sensor A, B, C front views, the Archive with its strap, the
# Tablet case, the closed recovery tag.
CASE_BOXES = [(276, 104, 540, 294), (704, 70, 960, 284), (1130, 4, 1340, 286), (256, 366, 934, 560), (1072, 348, 1398, 544), (290, 660, 480, 730)]
# PROP-VS-TOOLS (an adult of 400 px drawn beside them): tripod lying, pry bar, worn pry bar, ring
# crate, worn tripod (standing folded).
TOOL_BOXES = [(316, 206, 664, 328), (190, 634, 370, 682), (190, 744, 370, 790), (1100, 568, 1384, 868), (1316, 92, 1436, 440)]
TOOL_DRAW = MOUNTAIN_IDLE / 400


def keyed(src: Path, box: tuple[int, int, int, int], tol: int = 22) -> Image.Image:
    """A box of an opaque light-grey model sheet with its background made transparent (flood
    fill from the box border, so grey inside the drawing stays)."""
    img = Image.open(src).convert("RGB").crop(box)
    magic = (255, 0, 255)
    w, h = img.size
    for x in range(0, w, 6):
        for y in (0, h - 1):
            if img.getpixel((x, y)) != magic and sum(img.getpixel((x, y))) > 560:
                ImageDraw.floodfill(img, (x, y), magic, thresh=tol)
    for y in range(0, h, 6):
        for x in (0, w - 1):
            if img.getpixel((x, y)) != magic and sum(img.getpixel((x, y))) > 560:
                ImageDraw.floodfill(img, (x, y), magic, thresh=tol)
    rgba = img.convert("RGBA")
    px = rgba.load()
    for y in range(h):
        for x in range(w):
            if px[x, y][:3] == magic:
                px[x, y] = (0, 0, 0, 0)
    return rgba.crop(rgba.getbbox())


def seat3x2(parts: list[Image.Image | None], out: Path, side: int = 512, ground: int = 471) -> None:
    """Seats each part in a 512 px cell of a 3 x 2 sheet, centred, its lowest point on y=471,
    shrunk to fit when wider or taller than the cell."""
    sheet = Image.new("RGBA", (side * 3, side * 2), (0, 0, 0, 0))
    for i, p in enumerate(parts):
        if p is None:
            continue
        k = min(1.0, (side - 24) / p.width, (ground - 12) / p.height)
        if k < 1:
            p = p.resize((round(p.width * k), round(p.height * k)), Image.Resampling.LANCZOS)
        col, row = i % 3, i // 3
        sheet.alpha_composite(p, (col * side + (side - p.width) // 2, row * side + ground - p.height))
    sheet.save(out)


# Drawn widths (px) by shell, the size in the Decoy Carrier's hands (lesson B2; Guo 2026-12-23:
# the carried case must be the one on the floor): Sensor A and B 80 (ENM-DECOYCAR-CARRY and
# CARRY-WALK), Sensor C 64 (upright), the Archive 237 (ENM-DECOYCAR-LONG-WALK; 200 for the deeper
# three-quarter views of the wear sheet), the Tablet case 96, the tag 56, the Bay 210.
CASE_WIDE = {"a": 80, "b": 80, "c": 64, "archive": 237, "archive3q": 200, "tablet": 96, "tag": 56, "bay": 210, "cradle": 150}
# The case cells, six per sheet of CASE_SHEETS: (source, cell or box, shell). prop.vs-cases the
# intact genuine cases and the closed tag, prop.vs-wear-a scuffed (and the tagged Archive and
# Sensor A), prop.vs-wear-b damaged (and the Bay and the cradle), prop.vs-decoys-a and -b the
# twelve decoy designs in manifest order.
CASE_CELLS: list[tuple[str, int | tuple[int, int, int, int], str]] = [
    *[("PROP-VS-CASES", CASE_BOXES[i], k) for i, k in enumerate(["a", "b", "c", "archive", "tablet", "tag"])],
    ("PROP-VS-CASES-WEAR-A", 0, "a"), ("PROP-VS-CASES-WEAR-A", 1, "b"), ("PROP-VS-CASES-WEAR-A", 2, "c"),
    ("PROP-VS-CASES-WEAR-B", 0, "archive3q"), ("PROP-VS-CASES-WEAR-B", 3, "archive3q"), ("PROP-VS-CASES-WEAR-B", 2, "a"),
    ("PROP-VS-CASES-WEAR-A", 3, "a"), ("PROP-VS-CASES-WEAR-A", 4, "b"), ("PROP-VS-CASES-WEAR-A", 5, "c"),
    ("PROP-VS-CASES-WEAR-B", 1, "archive3q"), ("PROP-VS-CASES-WEAR-B", 4, "bay"), ("PROP-VS-CASES-WEAR-B", 5, "cradle"),
    ("PROP-VS-DECOYS-A", 0, "a"), ("PROP-VS-DECOYS-A", 1, "a"), ("PROP-VS-DECOYS-A", 2, "b"),
    ("PROP-VS-DECOYS-A", 3, "b"), ("PROP-VS-DECOYS-A", 4, "c"), ("PROP-VS-DECOYS-A", 5, "c"),
    ("PROP-VS-DECOYS-B", 0, "archive"), ("PROP-VS-DECOYS-B", 1, "archive"), ("PROP-VS-DECOYS-B", 2, "archive"),
    ("PROP-VS-DECOYS-B", 3, "tablet"), ("PROP-VS-DECOYS-B", 4, "tablet"), ("PROP-VS-DECOYS-B", 5, "tablet"),
]


# The five case sheets, six CASE_CELLS each in order.
CASE_SHEETS = ["prop.vs-cases", "prop.vs-wear-a", "prop.vs-wear-b", "prop.vs-decoys-a", "prop.vs-decoys-b"]


def case_sheets(base: Path, tmp: Path) -> list[str]:
    """Builds the five 3 x 2 case sheets with every case at its drawn width over 75 % (so each
    sheet draws at scale 1); returns the missing sources."""
    side, ground = 512, 471
    need = sorted({f"props/{src}.png" for src, _, _ in CASE_CELLS})
    gone = [r for r in need if not (base / r).exists()]
    if gone:
        return gone
    sheets = [Image.new("RGBA", (side * 3, side * 2), (0, 0, 0, 0)) for _ in CASE_SHEETS]
    for i, (src, where, shell) in enumerate(CASE_CELLS):
        path = base / f"props/{src}.png"
        if isinstance(where, tuple):
            part = keyed(path, where)
        else:
            img = Image.open(path).convert("RGBA")
            cw, ch = img.width // 3, img.height // 2
            col, row = where % 3, where // 3
            part = img.crop((col * cw, row * ch, (col + 1) * cw, (row + 1) * ch))
            part = part.crop(part.getbbox())
        k = CASE_WIDE[shell] / import_art.SCALE / part.width
        part = part.resize((max(1, round(part.width * k)), max(1, round(part.height * k))), Image.Resampling.LANCZOS)
        n, c = divmod(i, 6)
        col, row = c % 3, c // 3
        sheets[n].alpha_composite(part, (col * side + (side - part.width) // 2, row * side + ground - part.height))
    for key, img in zip(CASE_SHEETS, sheets):
        img.save(tmp / f"{key[5:]}.png")
    return []


def width_of(entry: dict, cell: int) -> int:
    c = entry["sheet"]["cells"][cell]
    return int(c["x1"]) - int(c["x0"])


def import_m37b(base: Path, assets: dict) -> list[str]:
    prov = import_stage2.provenance
    missing: list[str] = []
    for hero, folder, prefix, founder in B2_HEROES:
        looks = (
            [("s3.sheet", "", f"hero.{hero}.s3.sheet.idle", "s3"), ("sheet", "-BASE", f"hero.{hero}.sheet.idle", "base")]
            if founder
            else [("sheet", "", f"hero.{hero}.sheet.idle", "")]
        )
        for twin, look, idle_key, outfit in looks:
            idle = stand_height(assets, idle_key)
            idle_scale = assets[idle_key]["sheet"].get("scale", 1)
            for key, suffix, cell in M37B_SHEETS:
                stem = f"heroes/{folder}/{prefix}{look}-{suffix}"
                rel = f"{stem}_v2.png" if (base / f"{stem}_v2.png").exists() else f"{stem}.png"
                if not (base / rel).exists():
                    missing.append(rel)
                    continue
                name = "-".join(x for x in (hero, outfit, key) if x)
                e = import_art.convert(base / rel, name)
                ratio = height(e, cell) * idle_scale / idle
                e["sheet"]["scale"] = idle_scale if abs(ratio - 1) <= 0.03 else fit(e, cell, idle)
                print(f"hero.{hero}.{twin}.{key}: cell {cell} at idle scale {ratio:.3f} x idle -> scale {e['sheet']['scale']}")
                assets[f"hero.{hero}.{twin}.{key}"] = prov(e, rel, tool="Codex image generation", edits="Guo's own fix" if rel.endswith("INSPECT_v2.png") else None)
    idle_key = "enemy.decoycarrier.sheet.idle"
    idle = stand_height(assets, idle_key)
    scale = assets[idle_key]["sheet"].get("scale", 1)
    for key, suffix, cell in DECOYCAR:
        rel = f"enemies/decoycarrier/ENM-DECOYCAR-{suffix}.png"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        k = f"enemy.decoycarrier.sheet.{key}"
        e = import_art.convert(base / rel, name_of(k))
        e["sheet"]["scale"] = scale
        ratio = height(e, cell) * scale / idle
        note = "" if abs(ratio - 1) <= 0.03 else " (not upright: compare in the line-up)"
        print(f"{k}: cell {cell} at the idle's scale {ratio:.3f} x idle{note}")
        assets[k] = prov(e, rel)
    tmp = ROOT / "node_modules/.cache/vs-art"
    tmp.mkdir(parents=True, exist_ok=True)
    gone = case_sheets(base, tmp)
    if gone:
        missing.extend(gone)
    else:
        for n, key in enumerate(CASE_SHEETS):
            e = import_stage2.grid_sheet(tmp / f"{key[5:]}.png", key.replace(".", "-"), 3, 2, False)
            # Seated at the drawn size over 75 %, so the sheet draws at scale 1.
            e["sheet"]["scale"] = 1
            srcs = sorted({src for src, _, _ in CASE_CELLS[n * 6 : n * 6 + 6]})
            assets[key] = prov(
                e,
                ", ".join(f"props/{x}.png" for x in srcs),
                tool="Codex image generation" if srcs == ["PROP-VS-CASES"] else "Google Flow",
                edits=("cut out of the model sheet and keyed by Claude; " if "PROP-VS-CASES" in srcs else "keyed by Claude; ")
                + "each case fitted to its drawn width (CASE_WIDE); 75 %",
            )
    rel = "props/PROP-VS-TOOLS.png"
    if (base / rel).exists():
        parts = [keyed(base / rel, b) for b in TOOL_BOXES]
        seat3x2(parts + [None], tmp / "vs-tools.png")
        e = import_stage2.grid_sheet(tmp / "vs-tools.png", "prop-vs-tools", 3, 2, False)
        # Drawn beside a 400 px adult: the sheet is at 75 %, the parts at their source size.
        e["sheet"]["scale"] = round(TOOL_DRAW / import_art.SCALE, 3)
        assets["prop.vs-tools"] = prov(e, rel, edits="the loose tools and the ring crate cut out of the model sheet and keyed by Claude; 75 %")
    else:
        missing.append(rel)
    # M37d (Guo): the Depot shelf with the blue produce crate (cell 3) is the unrelated container.
    for key, stem in (("prop.vs-food", "PROP-VS-FOOD"), ("prop.vs-yard", "PROP-VS-YARD"), ("prop.vs-depot", "PROP-VS-DEPOT"), ("prop.vs-branch", "PROP-VS-BRANCH")):
        rel = f"props/{stem}.png"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        assets[key] = prov(import_stage2.grid_sheet(base / rel, key.replace(".", "-"), 3, 2, False), rel, tool="Google Flow", edits="keyed by Claude; 75 %")
    return missing


def lineup_m37b(assets: dict, out: Path) -> None:
    rows: list[list[tuple[str, Image.Image]]] = []
    for hero, _, _, founder in B2_HEROES:
        for twin in (["s3.sheet", "sheet"] if founder else ["sheet"]):
            k = f"hero.{hero}.{twin}"
            name = hero.replace("young-sheng-guo", "sheng").replace("liang-zhen", "liang") + (" S3" if twin.startswith("s3") else "")
            row = [(name, drawn(assets, f"{k}.idle"))]
            for key, _, cell in M37B_SHEETS:
                if f"{k}.{key}" in assets:
                    row.append((f"{key} {cell}", drawn(assets, f"{k}.{key}", cell)))
            rows.append(row)
    dc = [("decoycarrier", drawn(assets, "enemy.decoycarrier.sheet.idle"))]
    dc += [(f"{key} {cell}", drawn(assets, f"enemy.decoycarrier.sheet.{key}", cell)) for key, _, cell in DECOYCAR if f"enemy.decoycarrier.sheet.{key}" in assets]
    dc += [("dc floor 3", drawn(assets, "enemy.decoycarrier.sheet.carry", 3))]
    rows.append(dc)
    props = []
    for key, cells in [(k, range(6)) for k in CASE_SHEETS] + [("prop.vs-tools", range(5))]:
        for c in cells:
            if key in assets and assets[key]["sheet"]["cells"][c]:
                props.append((f"{key[8:]} {c}", drawn(assets, key, c)))
    rows.append([("Mountain", drawn(assets, "hero.mountain.s3.sheet.idle"))] + props[:17])
    rows.append([("Mountain", drawn(assets, "hero.mountain.s3.sheet.idle"))] + props[17:])
    pad = 14
    width = max(sum(f.width for _, f in r) + pad * (len(r) + 1) for r in rows)
    heights = [max(f.height for _, f in r) + 60 for r in rows]
    img = Image.new("RGB", (width, sum(heights) + 20), (236, 232, 222))
    d = ImageDraw.Draw(img)
    top = 10
    for r, h in zip(rows, heights):
        floor_y = top + h - 34
        d.line([(0, floor_y), (width, floor_y)], fill=(90, 90, 90), width=2)
        d.line([(0, floor_y - MOUNTAIN_IDLE), (width, floor_y - MOUNTAIN_IDLE)], fill=(200, 80, 60), width=1)
        x = pad
        for n, f in r:
            img.paste(f, (x, floor_y - f.height), f)
            d.text((x, floor_y + 6), f"{n} {f.height}", fill=(30, 30, 30))
            x += f.width + pad
        top += h
    # 256 colours keep the large sheet near 1.5 MB (the figures stay at draw scale).
    img.quantize(256, method=Image.Quantize.MEDIANCUT).save(out)
    print(f"line-up: {out} ({img.width}x{img.height})")


# --- M37c ----------------------------------------------------------------------------------------

# (kit, file prefix, [(sheet key, file suffix, upright cell checked against the idle)]).
M37C_ROLES = [
    ("salvbrawler", "SALVBRWL", [("attack", "ATTACK", 5), ("hit", "HIT", 0), ("walk", "WALK", 0), ("flee", "FLEE", 0)]),
    ("hookrunner", "HOOKRUN", [("attack", "ATTACK", 5), ("machine", "MACHINE", 1), ("hit", "HIT", 0), ("walk", "WALK", 0), ("flee", "FLEE", 0)]),
    ("eqguard", "EQGUARD", [("attack", "ATTACK", 0), ("guard", "GUARD", 0), ("hit", "HIT", 0), ("walk", "WALK", 0), ("flee", "FLEE", 0)]),
    ("caserigger", "RIGGER", [("attack", "ATTACK", 5), ("harness", "HARNESS", 5), ("haul-walk", "HAUL-WALK", 0), ("hit", "HIT", 0), ("walk", "WALK", 0), ("flee", "FLEE", 0)]),
    ("forger", "FORGER", [("attack", "ATTACK", 5), ("sleeve", "SLEEVE", 5), ("hit", "HIT", 0), ("walk", "WALK", 0), ("flee", "FLEE", 0)]),
    ("ivo", "IVO", [
        ("walk", "WALK", 0), ("walk-bar", "WALK-BAR", 0), ("walk-empty", "WALK-EMPTY", 0),
        ("case-a", "CASE-A", 5), ("case-b", "CASE-B", 5), ("case-break", "CASE-BREAK", 5),
        ("bar-a", "BAR-A", 0), ("bar-b", "BAR-B", 0), ("lift", "LIFT", 0), ("final", "FINAL", 0),
        ("guard", "GUARD", 0), ("hit", "HIT", 0), ("custody", "CUSTODY", 2), ("custody-walk", "CUSTODY-WALK", 0),
    ]),
]
FOLDER = {"salvbrawler": "salvbrawler", "hookrunner": "hookrunner", "eqguard": "eqguard", "caserigger": "caserigger", "forger": "forger", "ivo": "ivo"}
PAN = [("walk", "PAN-WALK"), ("carry", "PAN-CARRY"), ("carry-walk", "PAN-CARRY-WALK"), ("guide", "PAN-GUIDE")]
MARKET = [("stalls", "MARKET-STALLS"), ("alarm", "MARKET-ALARM")] + [
    (f"{w}-walk", f"{w.upper()}-WALK") for w in ("vendor", "tinker", "customer", "stall", "porter", "traveller")
]
# 2 x 2 machines: (key, source, output name, fit cell, target height in adults; 0: the cart's scale).
MACHINES = [
    ("vehicle.vs-cart.states", "vehicles/VEH-VS-CART-STATES.png", "vs-cart-states", 0, 0),
    ("vehicle.vs-crane", "vehicles/VEH-VS-CRANE.png", "vs-crane", 0, 2.1),
    ("vehicle.vs-lift", "vehicles/VEH-VS-LIFT.png", "vs-lift", 0, 1.3),
]
M37C_PROPS = [("prop.vs-cableway", "PROP-VS-CABLEWAY"), ("prop.vs-market", "PROP-VS-MARKET"), ("prop.vs-break-a", "PROP-VS-BREAK-A"), ("prop.vs-break-b", "PROP-VS-BREAK-B")]


def import_m37c(base: Path, assets: dict) -> list[str]:
    prov = import_stage2.provenance
    missing: list[str] = []
    for kit, prefix, sheets in M37C_ROLES:
        idle_key = f"enemy.{kit}.sheet.idle"
        idle = stand_height(assets, idle_key)
        scale = assets[idle_key]["sheet"].get("scale", 1)
        for key, suffix, cell in sheets:
            stem = f"enemies/{FOLDER[kit]}/ENM-{prefix}-{suffix}"
            rel = f"{stem}_v2.png" if (base / f"{stem}_v2.png").exists() else f"{stem}.png"
            if not (base / rel).exists():
                missing.append(rel)
                continue
            k = f"enemy.{kit}.sheet.{key}"
            e = import_art.convert(base / rel, name_of(k))
            e["sheet"]["scale"] = scale
            ratio = height(e, cell) * scale / idle
            note = "" if abs(ratio - 1) <= 0.03 else " (not upright: compare in the line-up)"
            print(f"{k}: cell {cell} at the idle's scale {ratio:.3f} x idle{note}")
            assets[k] = prov(e, rel, edits="colour-matched by Claude" if rel.endswith("_v2.png") and kit == "ivo" and "EMPTY" not in rel else None)
    # Pan Yue: her walk fitted to an adult; every sheet of hers at that scale.
    pan_scale = None
    for key, stem in PAN:
        rel = f"npcs/NPC-VS-{stem}.png"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        k = f"npc.vs-pan.{key}"
        e = import_art.convert(base / rel, k.replace(".", "-"))
        if pan_scale is None:
            pan_scale = fit(e, 0, MOUNTAIN_IDLE)
        e["sheet"]["scale"] = pan_scale
        print(f"{k}: cell 0 {round(height(e, 0) * pan_scale)} px (scale {pan_scale})")
        assets[k] = prov(e, rel)
    market_scale = None
    for key, stem in MARKET:
        rel = f"npcs/NPC-VS-{stem}.png"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        k = f"npc.vs-market.{key}"
        e = import_art.convert(base / rel, k.replace(".", "-"))
        if market_scale is None:
            market_scale = fit(e, 0, round(0.95 * MOUNTAIN_IDLE))
        e["sheet"]["scale"] = market_scale
        print(f"{k}: cell 0 {round(height(e, 0) * market_scale)} px (scale {market_scale})")
        assets[k] = prov(e, rel)
    cart_scale = assets.get(CART[0], {}).get("sheet", {}).get("scale", 1)
    for key, rel, name, cell, adults in MACHINES:
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_stage2.grid_sheet(base / rel, name, 2, 2, False)
        if adults:
            c = e["sheet"]["cells"][cell]
            e["sheet"]["scale"] = round(adults * MOUNTAIN_IDLE / max(1, c["foot"] - c["y0"]), 3)
        else:
            e["sheet"]["scale"] = cart_scale
        print(f"{key}: scale {e['sheet']['scale']}")
        assets[key] = prov(e, rel, tool="Google Flow", edits="keyed by Claude; 75 %")
    for key, stem in M37C_PROPS:
        rel = f"props/{stem}.png"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        assets[key] = prov(import_stage2.grid_sheet(base / rel, key.replace(".", "-"), 3, 2, False), rel, tool="Google Flow", edits="keyed by Claude; 75 %")
    rel = "vfx/VFX-VS-SHEET.png"
    if (base / rel).exists():
        assets["vfx.vs.sheet"] = prov(import_stage2.grid_sheet(base / rel, "vfx-vs-sheet", 3, 2, False), rel, tool="Google Flow", edits="keyed by Claude; 75 %")
    else:
        missing.append(rel)
    return missing


def lineup_m37c(assets: dict, out: Path) -> None:
    rows: list[list[tuple[str, Image.Image]]] = []
    for kit, _, sheets in M37C_ROLES:
        row = [("Mountain", drawn(assets, IDLE)), (kit, drawn(assets, f"enemy.{kit}.sheet.idle"))]
        row += [(f"{key} {cell}", drawn(assets, f"enemy.{kit}.sheet.{key}", cell)) for key, _, cell in sheets if f"enemy.{kit}.sheet.{key}" in assets]
        rows.append(row)
    people = [("Mountain", drawn(assets, IDLE))]
    people += [(f"pan {key}", drawn(assets, f"npc.vs-pan.{key}")) for key, _ in PAN if f"npc.vs-pan.{key}" in assets]
    people += [(f"stalls {c}", drawn(assets, "npc.vs-market.stalls", c)) for c in range(6) if "npc.vs-market.stalls" in assets]
    rows.append(people)
    machines = [("Mountain", drawn(assets, IDLE))]
    machines += [(f"{key.split('.')[1]} {c}", drawn(assets, key, c)) for key, *_ in MACHINES for c in range(4) if key in assets and assets[key]["sheet"]["cells"][c]]
    rows.append(machines)
    pad = 14
    width = max(sum(f.width for _, f in r) + pad * (len(r) + 1) for r in rows)
    heights = [max(f.height for _, f in r) + 60 for r in rows]
    img = Image.new("RGB", (width, sum(heights) + 20), (236, 232, 222))
    d = ImageDraw.Draw(img)
    top = 10
    for r, h in zip(rows, heights):
        floor_y = top + h - 34
        d.line([(0, floor_y), (width, floor_y)], fill=(90, 90, 90), width=2)
        d.line([(0, floor_y - MOUNTAIN_IDLE), (width, floor_y - MOUNTAIN_IDLE)], fill=(200, 80, 60), width=1)
        x = pad
        for n, f in r:
            img.paste(f, (x, floor_y - f.height), f)
            d.text((x, floor_y + 6), f"{n} {f.height}", fill=(30, 30, 30))
            x += f.width + pad
        top += h
    img.quantize(256, method=Image.Quantize.MEDIANCUT).save(out)
    print(f"line-up: {out} ({img.width}x{img.height})")


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    out = next((a.split("=", 1)[1] for a in sys.argv[1:] if a.startswith("--lineup=")), None)
    base = Path(args[0]).resolve()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    m37b = "--m37b" in sys.argv
    m37c = "--m37c" in sys.argv
    missing = import_m37c(base, assets) if m37c else import_m37b(base, assets) if m37b else import_anchors(base, assets)
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    if out:
        (lineup_m37c if m37c else lineup_m37b if m37b else lineup)(manifest["assets"], Path(out))
    if missing:
        print("missing:", ", ".join(missing))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
