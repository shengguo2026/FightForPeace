#!/usr/bin/env python3
"""M34a: imports the eleven approved *Medicine Road* Batch A3 anchor sheets for the Phase A
scale check (lessons W2 and AD1; M34a plan, "Phase A scale check on the anchors"). M34a puts
none of them into play; M34b and M34c import the rest of each character's sheets with the
scale fixed here.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_medicineroad.py ../pictures/FightForPeace [--only=anchors] [--lineup=out.png]

What it does (codex_prompts_medicine_road.md #009 to #019, the approved "Use" files of
APPROVED_VARIANTS.md):
  * Luo Jian idle (#009, `enemy.luojian.sheet.idle`), fitted from cell 0 to 1.05 x Mountain's
    idle (296 px drawn: 311 px; tall and rangy, the spec's look); his ride (#010,
    `enemy.luojian.sheet.mount-ride`, 2 x 2 at 75 %, drawn like the other mounted sheets).
  * The road-gang idles (#011 Roadblock Builder v2, #013 to #016) at 1.0 (296 px) from cell 0.
    The Cargo Snatcher and the Ridge Lookout measured 385 to 402 px at review; one scale per
    sheet still puts cell 0 at 296 px.
  * The Bike Harrier ride (#012, `enemy.harrier.sheet.mount-ride`, 2 x 2 at 75 %).
  * Bai Jing (#017, `npc.mr-baijing`, 3 x 2) at 1.0 from cell 0.
  * The clinic truck (#018, `vehicle.mr-clinic-truck.drive`, 2 x 2 at 75 %), fitted to about 1.75
    adult heights tall (518 px; about 2.5 adult heights long, see TRUCK_TALL).
  * Mountain's cargo carry (#019, `hero.mountain.s3.sheet.cargo`) at the scale of his Stage 3
    idle, so the check can hold it against his idle (must be 1.0 +/- 3 %).

--lineup writes the cast line-up picture at draw scale (Mountain, Luo, six roles, Bai Jing,
Mountain carrying, the truck; a 296 px guide line).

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

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
PUBLIC = ROOT / "apps/game/public"

MOUNTAIN_IDLE = 296
# Phase A finding (2026-12-20): at three adult heights long (888 px) the stubby cab-over truck of
# #018 stands 614 px, 2.07 adult heights, and its driver's silhouette reads half again a hero's
# size. A cab-over clinic truck is about 1.7 adult heights tall, so the truck is fitted by its
# height (1.75 x 296 = 518 px), which makes it about 750 px (2.5 adult heights) long.
TRUCK_TALL = round(1.75 * MOUNTAIN_IDLE)

# (manifest key, source path in the pictures repository, cell for the fit, target px drawn).
STANDING = [
    ("enemy.luojian.sheet.idle", "enemies/luojian/ENM-LUO-IDLE.png", 0, round(1.05 * MOUNTAIN_IDLE)),
    ("enemy.roadbuilder.sheet.idle", "enemies/roadbuilder/ENM-ROADBLD-IDLE_v2.png", 0, MOUNTAIN_IDLE),
    # Cell 0 is her crouch (227 px); cell 1 is her standing pose.
    ("enemy.casesnatch.sheet.idle", "enemies/casesnatch/ENM-CASESNAT-IDLE.png", 1, MOUNTAIN_IDLE),
    ("enemy.ridgelook.sheet.idle", "enemies/ridgelook/ENM-RIDGELK-IDLE.png", 0, MOUNTAIN_IDLE),
    ("enemy.towchain.sheet.idle", "enemies/towchain/ENM-TOWCHAIN-IDLE.png", 0, MOUNTAIN_IDLE),
    ("enemy.gangdisp.sheet.idle", "enemies/gangdisp/ENM-GANGDISP-IDLE.png", 0, MOUNTAIN_IDLE),
]
NPC = ("npc.mr-baijing", "npcs/NPC-MR-BAIJING.png", MOUNTAIN_IDLE)
MOUNTED = [
    ("enemy.luojian.sheet.mount-ride", "enemies/luojian/ENM-LUO-RIDE.png"),
    ("enemy.harrier.sheet.mount-ride", "enemies/harrier/ENM-HARRIER-RIDE.png"),
]
TRUCK = ("vehicle.mr-clinic-truck.drive", "vehicles/VEH-MR-CLINIC-DRIVE.png")
CARGO = ("hero.mountain.s3.sheet.cargo", "heroes/mountain/HERO-MTN-CARGO.png", "hero.mountain.s3.sheet.idle")


def height(entry: dict, cell: int) -> int:
    c = entry["sheet"]["cells"][cell] or next(x for x in entry["sheet"]["cells"] if x)
    return int(c["foot"]) - int(c["y0"])


def fit(entry: dict, cell: int, target: float) -> float:
    return round(target / max(1, height(entry, cell)), 3)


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
        print(f"{key}: scale {e['sheet']['scale']} (target {target} px)")
        assets[key] = prov(e, rel)
    key, rel, target = NPC
    if (base / rel).exists():
        e = import_stage2.grid_sheet(base / rel, "npc-mr-baijing", 3, 2, False, clear=16)
        e["sheet"]["scale"] = fit(e, 0, target)
        print(f"{key}: scale {e['sheet']['scale']} (target {target} px)")
        assets[key] = prov(e, rel, edits="75 %")
    else:
        missing.append(rel)
    for key, rel in MOUNTED:
        if not (base / rel).exists():
            missing.append(rel)
            continue
        assets[key] = prov(import_stage2.grid_sheet(base / rel, name_of(key), 2, 2, False), rel, edits="75 %")
    key, rel = TRUCK
    if (base / rel).exists():
        e = import_stage2.grid_sheet(base / rel, "mr-clinic-truck-drive", 2, 2, False)
        tallest = max(c["foot"] - c["y0"] for c in e["sheet"]["cells"] if c)
        e["sheet"]["scale"] = round(TRUCK_TALL / tallest, 3)
        print(f"{key}: scale {e['sheet']['scale']} ({tallest} px tall -> {TRUCK_TALL} px)")
        assets[key] = prov(e, rel, edits="75 %")
    else:
        missing.append(rel)
    key, rel, idle_key = CARGO
    if (base / rel).exists():
        e = import_art.convert(base / rel, "mountain-s3-cargo")
        e["sheet"]["scale"] = assets[idle_key]["sheet"].get("scale", 1)
        assets[key] = prov(e, rel)
    else:
        missing.append(rel)
    return missing


def drawn(assets: dict, key: str, cell: int = 0) -> Image.Image:
    """One cell of a sheet cropped to its figure, at draw scale."""
    e = assets[key]
    s = e["sheet"]
    img = Image.open(PUBLIC / e["url"]).convert("RGBA")
    cw = s.get("w", s["cell"])
    c = s["cells"][cell]
    col, row = cell % s["cols"], cell // s["cols"]
    box = (col * cw + c["x0"], row * s["cell"] + c["y0"], col * cw + c["x1"], row * s["cell"] + c["foot"])
    fig = img.crop(box)
    k = s.get("scale", 1)
    return fig.resize((max(1, round(fig.width * k)), max(1, round(fig.height * k))), Image.Resampling.LANCZOS)


def lineup(assets: dict, out: Path) -> None:
    cast: list[tuple] = [
        ("Mountain", "hero.mountain.s3.sheet.idle"),
        ("Luo Jian", "enemy.luojian.sheet.idle"),
        ("Roadblock", "enemy.roadbuilder.sheet.idle"),
        ("Snatcher", "enemy.casesnatch.sheet.idle", 1),
        ("Lookout", "enemy.ridgelook.sheet.idle"),
        ("Tow-Chain", "enemy.towchain.sheet.idle"),
        ("Dispatcher", "enemy.gangdisp.sheet.idle"),
        ("Bai Jing", "npc.mr-baijing"),
        ("Mtn carry", "hero.mountain.s3.sheet.cargo", 1),
    ]
    # Standing cells (the Cargo Snatcher's cell 0 is a crouch, Mountain's carry cell 0 a lift).
    figs = [(c[0], drawn(assets, c[1], c[2] if len(c) > 2 else 0)) for c in cast]
    truck = drawn(assets, TRUCK[0])
    pad, floor_y = 24, 40 + max(truck.height, *(f.height for _, f in figs))
    w = sum(f.width for _, f in figs) + pad * (len(figs) + 1) + truck.width + pad
    h = floor_y + 60
    img = Image.new("RGB", (w, h), (236, 232, 222))
    d = ImageDraw.Draw(img)
    d.line([(0, floor_y), (w, floor_y)], fill=(90, 90, 90), width=2)
    d.line([(0, floor_y - MOUNTAIN_IDLE), (w, floor_y - MOUNTAIN_IDLE)], fill=(200, 80, 60), width=1)
    d.text((6, floor_y - MOUNTAIN_IDLE - 14), "296 px (Mountain idle)", fill=(200, 80, 60))
    x = pad
    for n, f in figs:
        img.paste(f, (x, floor_y - f.height), f)
        d.text((x, floor_y + 8), f"{n} {f.height}px", fill=(30, 30, 30))
        x += f.width + pad
    img.paste(truck, (x, floor_y - truck.height), truck)
    d.text((x, floor_y + 8), f"Clinic truck {truck.width}px long", fill=(30, 30, 30))
    # Second row: the mounted sheets beside the hero bike, at draw scale.
    rides = [
        ("Mountain bike", "hero.mountain.s3.sheet.mount-ride"),
        ("Luo Jian ride", "enemy.luojian.sheet.mount-ride"),
        ("Harrier ride", "enemy.harrier.sheet.mount-ride"),
    ]
    rfigs = [(n, drawn(assets, k)) for n, k in rides]
    row2 = 40 + max(f.height for _, f in rfigs)
    full = Image.new("RGB", (w, h + row2 + 60), (236, 232, 222))
    full.paste(img, (0, 0))
    d = ImageDraw.Draw(full)
    y2 = h + row2
    d.line([(0, y2), (w, y2)], fill=(90, 90, 90), width=2)
    x = pad
    for n, f in rfigs:
        full.paste(f, (x, y2 - f.height), f)
        d.text((x, y2 + 8), f"{n} {f.height}px tall, {f.width}px long", fill=(30, 30, 30))
        x += f.width + pad * 3
    img = full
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


if __name__ == "__main__":
    main()
