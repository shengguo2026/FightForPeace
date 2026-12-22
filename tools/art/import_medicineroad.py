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

M34b (`--only=m34b`, plan docs/superpowers/plans/2026-12-14-m34b-medicine-road-convoy.md):
  * B2 hero sheets #051 to #084: CARGO, CARGO-WALK and WORK for every look (the founders' Stage
    3 outfit as `hero.<id>.s3.sheet.<key>`, their base outfit as the plain `hero.<id>.sheet.<key>`;
    Lin Lan, Young Sheng Guo and Liang Zhen as `hero.<id>.sheet.<key>`) and RESTRAIN for Young
    Sheng Guo and Liang Zhen. Each sheet is fitted from a standing cell (carry stance 1, walk 0,
    the all-clear signal 5, standing back 5) to the drawn height of its outfit's idle, so every
    sheet stands within 3 % of it (lesson B5; Lin Lan's older sheets stand about 470 px, her B2
    sheets 403 px).
  * Bai Jing's walk (#133, `npc.mr-baijing.walk`) at her idle scale.
  * The clinic truck's states and rear (#139, #140; 2 x 2) at the drive sheet's scale, and
    the road bikes (#141, 3 x 2; imported as 2 x 2 by M34b, which cut the pictures in half,
    corrected by M34c).
  * The Medicine Road props (#142 to #150, `prop.mr-<name>`, 3 x 2) and effects (#151).

M34c (`--only=m34c`, plan docs/superpowers/plans/2026-12-14-m34c-medicine-road-gang-and-luo.md):
  * B3 Luo Jian (#085 to #099) and B4 the road gang (#100 to #132): every on-foot sheet at the
    scale of its idle (one scale per kit; measured exceptions in size_fixes.py); the mounted
    sheets 2 x 2 at 75 % beside the ride sheets.
  * Fang Guangming (#134, #135), Deng Hao (#136, #137) and the clinic staff (#138), 3 x 2 at
    75 %, fitted from a standing cell to 296 px.
  * The riderless bikes (#141, `vehicle.mr-bikes`, 3 x 2) at the height of the ridden ones.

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


# M34b: (hero id, folder, file prefix, founder with two outfits).
B2_HEROES = [
    ("mountain", "mountain", "HERO-MTN", True),
    ("river", "river", "HERO-RIV", True),
    ("wind", "wind", "HERO-WND", True),
    ("fire", "fire", "HERO-FIR", True),
    ("lin-lan", "linlan", "HERO-LIN", False),
    ("young-sheng-guo", "sheng", "HERO-SHG", False),
    ("liang-zhen", "liang", "HERO-LZ", False),
]
# (sheet key, file suffix, the standing cell it is fitted from).
B2_SHEETS = [("cargo", "CARGO", 1), ("cargo-walk", "CARGO-WALK", 0), ("work", "WORK", 5)]
# The approved redo of a sheet, where there is one (APPROVED_VARIANTS.md).
B2_APPROVED = {"HERO-MTN-BASE-CARGO-WALK": "HERO-MTN-BASE-CARGO-WALK_v2.png"}
MR_PROPS = ["CASES", "FOOD", "BARRIERS", "YARD", "FOREST", "TUNNEL", "VIADUCT", "CLINIC", "BRANCH"]


def stand_height(assets: dict, key: str) -> float:
    e = assets[key]
    return height(e, 0) * e["sheet"].get("scale", 1)


def import_m34b(base: Path, assets: dict) -> list[str]:
    prov = import_stage2.provenance
    missing: list[str] = []
    for hero, folder, prefix, founder in B2_HEROES:
        looks = (
            [("s3.sheet", "", f"hero.{hero}.s3.sheet.idle"), ("sheet", "-BASE", f"hero.{hero}.sheet.idle")]
            if founder
            else [("sheet", "", f"hero.{hero}.sheet.idle")]
        )
        sheets = list(B2_SHEETS)
        if hero in ("young-sheng-guo", "liang-zhen"):
            sheets.append(("restrain", "RESTRAIN", 5))
        for twin, look, idle_key in looks:
            target = stand_height(assets, idle_key)
            for key, suffix, cell in sheets:
                stem = f"{prefix}{look}-{suffix}"
                rel = f"heroes/{folder}/{B2_APPROVED.get(stem, stem + '.png')}"
                if not (base / rel).exists():
                    missing.append(rel)
                    continue
                outfit = "s3" if twin.startswith("s3") else ("base" if founder else "")
                name = f"{hero}-{outfit}-{key}".replace("--", "-")
                e = import_art.convert(base / rel, name.strip("-"))
                e["sheet"]["scale"] = fit(e, cell, target)
                assets[f"hero.{hero}.{twin}.{key}"] = prov(e, rel)
    # Bai Jing's walk at her idle's scale.
    rel = "npcs/NPC-MR-BAIJING-WALK.png"
    if (base / rel).exists():
        e = import_stage2.grid_sheet(base / rel, "npc-mr-baijing-walk", 3, 2, False, clear=16)
        e["sheet"]["scale"] = fit(e, 0, stand_height(assets, "npc.mr-baijing"))
        assets["npc.mr-baijing.walk"] = prov(e, rel, edits="75 %")
    else:
        missing.append(rel)
    # The truck's states and rear at the drive sheet's scale (one truck, one size).
    truck_scale = assets[TRUCK[0]]["sheet"].get("scale", 1)
    for key, rel in (
        ("vehicle.mr-clinic-truck.states", "vehicles/VEH-MR-CLINIC-STATES.png"),
        ("vehicle.mr-clinic-truck.rear", "vehicles/VEH-MR-CLINIC-REAR.png"),
    ):
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_stage2.grid_sheet(base / rel, key.replace(".", "-"), 2, 2, False)
        if key.startswith("vehicle.mr-clinic"):
            e["sheet"]["scale"] = truck_scale
        assets[key] = prov(e, rel, edits="75 %")
    for p in MR_PROPS:
        rel = f"props/PROP-MR-{p}.png"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        key = f"prop.mr-{p.lower()}"
        assets[key] = prov(import_stage2.grid_sheet(base / rel, key.replace(".", "-"), 3, 2, False), rel, edits="75 %")
    rel = "vfx/VFX-MR-SHEET.png"
    if (base / rel).exists():
        assets["prop.mr-vfx"] = prov(import_stage2.grid_sheet(base / rel, "prop-mr-vfx", 3, 2, False), rel, edits="75 %")
    else:
        missing.append(rel)
    return missing


# M34c: kit -> (folder, file prefix, sheet suffixes at the idle's scale, mounted 2 x 2 sheets).
GANG: dict[str, tuple[str, str, list[str], list[str]]] = {
    "luojian": (
        "luojian",
        "ENM-LUO",
        ["WALK", "WALK-UNARMED", "BATON-A", "BATON-B", "DISARM", "FISTS-A", "FISTS-B", "GUARD", "HIT", "CUSTODY", "CUSTODY-WALK"],
        ["RIDE", "MOUNT-ATTACK", "DISMOUNT"],
    ),
    "roadbuilder": ("roadbuilder", "ENM-ROADBLD", ["ATTACK", "BUILD", "HIT", "WALK", "FLEE"], []),
    "harrier": ("harrier", "ENM-HARRIER", ["IDLE", "ATTACK", "HIT", "WALK", "FLEE"], ["RIDE", "MOUNT-ATTACK", "DISMOUNT"]),
    "casesnatch": ("casesnatch", "ENM-CASESNAT", ["ATTACK", "SNATCH", "CARRY-RUN", "HIT", "WALK", "FLEE"], []),
    "ridgelook": ("ridgelook", "ENM-RIDGELK", ["ATTACK", "SLING", "HIT", "WALK", "FLEE"], []),
    "towchain": ("towchain", "ENM-TOWCHAIN", ["ATTACK", "CHAIN", "HIT", "WALK", "FLEE"], []),
    "gangdisp": ("gangdisp", "ENM-GANGDISP", ["ATTACK", "SIGNAL", "HIT", "WALK", "FLEE"], []),
}
# The approved redo of a sheet, where there is one (APPROVED_VARIANTS.md).
GANG_APPROVED = {"ENM-LUO-WALK-UNARMED": "ENM-LUO-WALK-UNARMED_v2.png"}
MOUNT_KEYS = {"RIDE": "mount-ride", "MOUNT-ATTACK": "mount-attack", "DISMOUNT": "mount-dismount"}
# npc key -> (file, the standing cell it is fitted from).
MR_NPCS = {
    "npc.mr-fang": ("NPC-MR-FANG", 5),
    "npc.mr-fang.walk": ("NPC-MR-FANG-WALK", 0),
    "npc.mr-denghao": ("NPC-MR-DENGHAO", 5),
    "npc.mr-denghao.walk": ("NPC-MR-DENGHAO-WALK", 0),
    "npc.mr-clinic-staff": ("NPC-MR-CLINIC-STAFF", 0),
}


def import_m34c(base: Path, assets: dict) -> list[str]:
    prov = import_stage2.provenance
    missing: list[str] = []
    for kit, (folder, prefix, sheets, mounts) in GANG.items():
        for suffix in sheets:
            rel = f"enemies/{folder}/{GANG_APPROVED.get(f'{prefix}-{suffix}', f'{prefix}-{suffix}.png')}"
            if not (base / rel).exists():
                missing.append(rel)
                continue
            key = f"enemy.{kit}.sheet.{suffix.lower()}"
            e = import_art.convert(base / rel, name_of(key))
            idle = assets.get(f"enemy.{kit}.sheet.idle")
            # The Harrier has no A3 idle: hers is fitted here from cell 0.
            e["sheet"]["scale"] = fit(e, 0, MOUNTAIN_IDLE) if suffix == "IDLE" else idle["sheet"].get("scale", 1)
            assets[key] = prov(e, rel)
        for suffix in mounts:
            rel = f"enemies/{folder}/{prefix}-{suffix}.png"
            if not (base / rel).exists():
                missing.append(rel)
                continue
            key = f"enemy.{kit}.sheet.{MOUNT_KEYS[suffix]}"
            assets[key] = prov(import_stage2.grid_sheet(base / rel, name_of(key), 2, 2, False), rel, edits="75 %")
    for key, (stem, cell) in MR_NPCS.items():
        rel = f"npcs/{stem}.png"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_stage2.grid_sheet(base / rel, key.replace(".", "-"), 3, 2, False, clear=16)
        e["sheet"]["scale"] = fit(e, cell, MOUNTAIN_IDLE)
        assets[key] = prov(e, rel, edits="75 %")
    rel = "vehicles/VEH-MR-BIKES.png"
    if (base / rel).exists():
        assets["vehicle.mr-bikes"] = prov(import_stage2.grid_sheet(base / rel, "vehicle-mr-bikes", 3, 2, False), rel, edits="75 %")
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
    only = next((a.split("=", 1)[1] for a in sys.argv[1:] if a.startswith("--only=")), None)
    missing = import_anchors(base, assets) if only in (None, "anchors") else []
    if only in (None, "m34b"):
        missing += import_m34b(base, assets)
    if only in (None, "m34c"):
        missing += import_m34c(base, assets)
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
