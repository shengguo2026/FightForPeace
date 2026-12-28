#!/usr/bin/env python3
"""M39a: imports the ten approved Stage 7 Part A anchor sheets for the Phase A scale check
(lessons W2 and AD1; M39a plan, "Phase A scale check on the anchors"). M39a puts none of them
into play; M39b to M39e import the rest of each character's sheets with the scale fixed here.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage7.py ../pictures/FightForPeace [--lineup=docs/art/m39a-lineup.png]

What it does (codex_prompts_stage7.md Part A, the approved "Use" files #012 to #021 of
APPROVED_VARIANTS.md; all made in Google Flow and refit by Claude to 400 px standing figures with
the feet on y=471, or 560 px bikes):
  * Silas Kern's idle (`enemy.silas.sheet.idle`) at 1.06 x Mountain's idle (314 px: tall and
    spare), from cell 0 (standing guard).
  * The six cleanup-crew role idles (`enemy.suppressor|grabber|escort|disabler|eraser|cntrcpt.
    sheet.idle`) at 1.0 (296 px), each from cell 0. The Shield Escort is measured without the
    panel: the fit is the figure's height, and the panel, held on the left forearm in front of
    the chest, is lower than the head.
  * The credential courier's ride (`enemy.credcourier.sheet.ride`) and the Mountain Guardian's
    cargo-bike ride (`hero.mountain.s3.sheet.cbike-ride`, the anchor of the 56 cargo-bike
    sheets), 2 x 2 at 75 %, drawn like the other mounted sheets (the Stage 6 hero bike rider);
    the line-up shows both against `hero.mountain.s3.sheet.mount-ride`.
  * Wenshou (`robot.wenshou.drive`, 2 x 2 at 75 %), fitted by its widest cell to about one adult
    height long (296 px), so its lamp top stands near the hip (spec §25.3: waist high).

--lineup writes the cast line-up picture at draw scale (Mountain, Silas, the six roles, Mountain
on his Stage 6 bike, Mountain on the cargo bike, the courier, Wenshou; a 296 px guide line and a
hip line).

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

IDLE = "hero.mountain.s3.sheet.idle"
BIKE = "hero.mountain.s3.sheet.mount-ride"
WENSHOU_LONG = MOUNTAIN_IDLE

# (manifest key, source, output name, fit cell, target px drawn).
STANDING = [
    ("enemy.silas.sheet.idle", "enemies/silas/ENM-SILAS-IDLE.png", "silas-idle", 0, round(1.06 * MOUNTAIN_IDLE)),
    ("enemy.suppressor.sheet.idle", "enemies/suppressor/ENM-SUPPR-IDLE.png", "suppressor-idle", 0, MOUNTAIN_IDLE),
    ("enemy.grabber.sheet.idle", "enemies/grabber/ENM-GRABBER-IDLE.png", "grabber-idle", 0, MOUNTAIN_IDLE),
    ("enemy.escort.sheet.idle", "enemies/escort/ENM-ESCORT-IDLE.png", "escort-idle", 0, MOUNTAIN_IDLE),
    ("enemy.disabler.sheet.idle", "enemies/disabler/ENM-DISABLER-IDLE.png", "disabler-idle", 0, MOUNTAIN_IDLE),
    ("enemy.eraser.sheet.idle", "enemies/eraser/ENM-ERASER-IDLE.png", "eraser-idle", 0, MOUNTAIN_IDLE),
    ("enemy.cntrcpt.sheet.idle", "enemies/cntrcpt/ENM-CNTRCPT-IDLE.png", "cntrcpt-idle", 0, MOUNTAIN_IDLE),
]
# (manifest key, source, output name): mounted 2 x 2 sheets, drawn like the other mounted sheets.
MOUNTED = [
    ("enemy.credcourier.sheet.ride", "enemies/credcourier/ENM-CREDCOUR-RIDE.png", "credcourier-ride"),
    ("hero.mountain.s3.sheet.cbike-ride", "heroes/mountain/HERO-MTN-CBIKE-RIDE.png", "mountain-s3-cbike-ride"),
]
WENSHOU = ("robot.wenshou.drive", "vehicles/VEH-S7-ROBOT-DRIVE.png", "wenshou-drive")


def import_anchors(base: Path, assets: dict) -> list[str]:
    prov = import_stage2.provenance
    missing: list[str] = []
    for key, rel, name, cell, target in STANDING:
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_art.convert(base / rel, name)
        e["sheet"]["scale"] = fit(e, cell, target)
        print(f"{key}: cell {cell} {height(e, cell)} px, scale {e['sheet']['scale']} (target {target} px)")
        assets[key] = prov(e, rel, tool="Google Flow")
    for key, rel, name in MOUNTED:
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_stage2.grid_sheet(base / rel, name, 2, 2, False)
        cells = [c for c in e["sheet"]["cells"] if c]
        longest = max(c["x1"] - c["x0"] for c in cells)
        tallest = max(c["foot"] - c["y0"] for c in cells)
        print(f"{key}: {longest} px long, {tallest} px tall in the sheet (75 %)")
        assets[key] = prov(e, rel, tool="Google Flow", edits="75 %")
    key, rel, name = WENSHOU
    if (base / rel).exists():
        e = import_stage2.grid_sheet(base / rel, name, 2, 2, False)
        cells = [c for c in e["sheet"]["cells"] if c]
        longest = max(c["x1"] - c["x0"] for c in cells)
        tallest = max(c["foot"] - c["y0"] for c in cells)
        e["sheet"]["scale"] = round(WENSHOU_LONG / longest, 3)
        k = e["sheet"]["scale"]
        print(
            f"{key}: scale {k} ({longest} px long -> {WENSHOU_LONG} px; "
            f"{round(tallest * k)} px tall, {tallest * k / MOUNTAIN_IDLE:.2f} adults)"
        )
        assets[key] = prov(e, rel, tool="Google Flow", edits="75 %")
    else:
        missing.append(rel)
    return missing


def lineup(assets: dict, out: Path) -> None:
    figs: list[tuple[str, Image.Image]] = [("Mountain", drawn(assets, IDLE))]
    for key, _, _, cell, _ in STANDING:
        figs.append((key.split(".")[1], drawn(assets, key, cell)))
    if BIKE in assets:
        figs.append(("mtn S6 bike", drawn(assets, BIKE)))
    for key, _, _ in MOUNTED:
        figs.append((key.split(".")[-1] if key.startswith("hero") else key.split(".")[1], drawn(assets, key)))
    figs.append(("wenshou", drawn(assets, WENSHOU[0])))
    pad = 24
    floor_y = 40 + max(f.height for _, f in figs)
    w = sum(f.width for _, f in figs) + pad * (len(figs) + 1)
    h = floor_y + 60
    img = Image.new("RGB", (w, h), (236, 232, 222))
    d = ImageDraw.Draw(img)
    d.line([(0, floor_y), (w, floor_y)], fill=(90, 90, 90), width=2)
    d.line([(0, floor_y - MOUNTAIN_IDLE), (w, floor_y - MOUNTAIN_IDLE)], fill=(200, 80, 60), width=1)
    d.text((6, floor_y - MOUNTAIN_IDLE - 14), "296 px (Mountain idle)", fill=(200, 80, 60))
    hip = round(MOUNTAIN_IDLE * 0.55)
    d.line([(0, floor_y - hip), (w, floor_y - hip)], fill=(60, 120, 200), width=1)
    d.text((6, floor_y - hip - 14), "hip (0.55)", fill=(60, 120, 200))
    x = pad
    for n, f in figs:
        img.paste(f, (x, floor_y - f.height), f)
        d.text((x, floor_y + 8), f"{n} {f.width}x{f.height}px", fill=(30, 30, 30))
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
