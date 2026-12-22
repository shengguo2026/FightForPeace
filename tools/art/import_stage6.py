#!/usr/bin/env python3
"""M36a: imports the eleven approved Stage 6 Part A anchor sheets for the Phase A scale check
(lessons W2 and AD1; M36a plan, "Phase A scale check on the anchors"). M36a puts none of them
into play; M36b to M36d import the rest of each character's sheets with the scale fixed here.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage6.py ../pictures/FightForPeace [--lineup=docs/art/m36a-lineup.png]

What it does (codex_prompts_stage6.md Part A, the approved "Use" files of APPROVED_VARIANTS.md):
  * Hollis Brandt idle (`enemy.brandt.sheet.idle`, made in Google Flow: measured again, AD1),
    fitted from cell 0 to 1.04 x Mountain's idle (296 px drawn: 308 px; lean and very upright).
  * The six role idles and the courier (`enemy.<kit>.sheet.idle` for striker, retshield,
    hijacktech, gunner, recspec, breacher, courier) at 1.0 (296 px) from cell 0. The Retrieval
    Shield is measured without the shield: the fit is the figure's height, and the shield,
    held in front at chest height, is lower than the head.
  * Mountain's compact automatic (`hero.mountain.s3.sheet.auto`) at the scale of his Stage 3
    idle, so the check can hold it against his idle (must be 1.0 +/- 3 %).
  * The district cart (`vehicle.s6-cart.drive`, 2 x 2 at 75 %), fitted by its length to about
    1.6 adult heights (474 px), seat at the hip.
  * Tieniu (`robot.tieniu.drive`, the approved v2, 2 x 2 at 75 %), fitted by its length to about
    one adult height (296 px), so it stands knee-high (S6-12).

--lineup writes the cast line-up picture at draw scale (Mountain, Mountain with the automatic,
Brandt, the six roles, the courier, the cart, Tieniu; a 296 px guide line and a knee line).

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
from import_medicineroad import MOUNTAIN_IDLE, drawn, fit, height  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"

CART_LONG = round(1.6 * MOUNTAIN_IDLE)
TIENIU_LONG = MOUNTAIN_IDLE

# (manifest key, source path in the pictures repository, cell for the fit, target px drawn).
STANDING = [
    ("enemy.brandt.sheet.idle", "enemies/brandt/ENM-BRANDT-IDLE.png", 0, round(1.04 * MOUNTAIN_IDLE)),
    ("enemy.striker.sheet.idle", "enemies/striker/ENM-STRIKER-IDLE.png", 0, MOUNTAIN_IDLE),
    ("enemy.retshield.sheet.idle", "enemies/retshield/ENM-RETSHLD-IDLE.png", 0, MOUNTAIN_IDLE),
    ("enemy.hijacktech.sheet.idle", "enemies/hijacktech/ENM-HIJACK-IDLE.png", 0, MOUNTAIN_IDLE),
    ("enemy.gunner.sheet.idle", "enemies/gunner/ENM-GUNNER-IDLE.png", 0, MOUNTAIN_IDLE),
    ("enemy.recspec.sheet.idle", "enemies/recspec/ENM-RECSPEC-IDLE.png", 0, MOUNTAIN_IDLE),
    ("enemy.breacher.sheet.idle", "enemies/breacher/ENM-BREACHER-IDLE.png", 0, MOUNTAIN_IDLE),
    ("enemy.courier.sheet.idle", "enemies/courier/ENM-COURIER-IDLE.png", 0, MOUNTAIN_IDLE),
]
FLOW = {"enemy.brandt.sheet.idle"}
AUTO = ("hero.mountain.s3.sheet.auto", "heroes/mountain/HERO-MTN-AUTO.png", "hero.mountain.s3.sheet.idle")
# (manifest key, source, output name, target length px).
VEHICLES = [
    ("vehicle.s6-cart.drive", "vehicles/VEH-S6-CART-DRIVE.png", "s6-cart-drive", CART_LONG),
    ("robot.tieniu.drive", "vehicles/VEH-S6-TIENIU-DRIVE_v2.png", "tieniu-drive", TIENIU_LONG),
]


def name_of(key: str) -> str:
    return key.replace("enemy.", "").replace(".sheet.", "-").replace(".", "-")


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
        tool = "Google Flow" if key in FLOW else "Codex image generation"
        assets[key] = prov(e, rel, tool=tool)
    key, rel, idle_key = AUTO
    if (base / rel).exists():
        e = import_art.convert(base / rel, "mountain-s3-auto")
        e["sheet"]["scale"] = assets[idle_key]["sheet"].get("scale", 1)
        assets[key] = prov(e, rel)
        idle = height(assets[idle_key], 0) * assets[idle_key]["sheet"].get("scale", 1)
        auto = height(e, 0) * e["sheet"]["scale"]
        print(f"{key}: cell 0 {auto:.0f} px drawn against idle {idle:.0f} px ({auto / idle:.3f} x)")
    else:
        missing.append(rel)
    for key, rel, name, long in VEHICLES:
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_stage2.grid_sheet(base / rel, name, 2, 2, False)
        cells = [c for c in e["sheet"]["cells"] if c]
        longest = max(c["x1"] - c["x0"] for c in cells)
        tallest = max(c["foot"] - c["y0"] for c in cells)
        e["sheet"]["scale"] = round(long / longest, 3)
        print(
            f"{key}: scale {e['sheet']['scale']} ({longest} px long -> {long} px; "
            f"{round(tallest * e['sheet']['scale'])} px tall)"
        )
        assets[key] = prov(e, rel, tool="Google Flow" if "_v2" in rel or "TIENIU" in rel else "Codex image generation", edits="75 %")
    return missing


def lineup(assets: dict, out: Path) -> None:
    cast: list[tuple[str, str]] = [
        ("Mountain", "hero.mountain.s3.sheet.idle"),
        ("Mtn automatic", "hero.mountain.s3.sheet.auto"),
        ("Brandt", "enemy.brandt.sheet.idle"),
        ("Striker", "enemy.striker.sheet.idle"),
        ("Ret. Shield", "enemy.retshield.sheet.idle"),
        ("Hijack Tech", "enemy.hijacktech.sheet.idle"),
        ("Gunner", "enemy.gunner.sheet.idle"),
        ("Rec. Specialist", "enemy.recspec.sheet.idle"),
        ("Breacher", "enemy.breacher.sheet.idle"),
        ("Courier", "enemy.courier.sheet.idle"),
    ]
    figs = [(n, drawn(assets, k)) for n, k in cast]
    machines = [(n, drawn(assets, k)) for n, k in (("Cart", VEHICLES[0][0]), ("Tieniu", VEHICLES[1][0]))]
    pad = 24
    floor_y = 40 + max(f.height for _, f in figs + machines)
    w = sum(f.width for _, f in figs + machines) + pad * (len(figs) + len(machines) + 1)
    h = floor_y + 60
    img = Image.new("RGB", (w, h), (236, 232, 222))
    d = ImageDraw.Draw(img)
    d.line([(0, floor_y), (w, floor_y)], fill=(90, 90, 90), width=2)
    d.line([(0, floor_y - MOUNTAIN_IDLE), (w, floor_y - MOUNTAIN_IDLE)], fill=(200, 80, 60), width=1)
    d.text((6, floor_y - MOUNTAIN_IDLE - 14), "296 px (Mountain idle)", fill=(200, 80, 60))
    knee = round(MOUNTAIN_IDLE * 0.28)
    hip = round(MOUNTAIN_IDLE * 0.5)
    for y, label in ((knee, "knee"), (hip, "hip")):
        d.line([(0, floor_y - y), (w, floor_y - y)], fill=(80, 120, 200), width=1)
        d.text((6, floor_y - y - 14), label, fill=(80, 120, 200))
    x = pad
    for n, f in figs:
        img.paste(f, (x, floor_y - f.height), f)
        d.text((x, floor_y + 8), f"{n} {f.height}px", fill=(30, 30, 30))
        x += f.width + pad
    for n, f in machines:
        img.paste(f, (x, floor_y - f.height), f)
        d.text((x, floor_y + 8), f"{n} {f.width}px long, {f.height}px tall", fill=(30, 30, 30))
        x += f.width + pad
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
