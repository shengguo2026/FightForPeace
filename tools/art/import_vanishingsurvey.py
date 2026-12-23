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


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    out = next((a.split("=", 1)[1] for a in sys.argv[1:] if a.startswith("--lineup=")), None)
    base = Path(args[0]).resolve()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    missing = import_anchors(base, assets)
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    if out:
        lineup(manifest["assets"], Path(out))
    if missing:
        print("missing:", ", ".join(missing))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
