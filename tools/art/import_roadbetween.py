#!/usr/bin/env python3
"""M38a: imports the nine approved *Road Between* Part A anchor sheets for the Phase A scale
check (lessons W2 and AD1; M38a plan, "Phase A scale check on the anchors"). M38a puts none of
them into play; M38b to M38d import the rest of each character's sheets with the scale fixed
here.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_roadbetween.py ../pictures/FightForPeace [--lineup=docs/art/m38a-lineup.png]

What it does (codex_prompts_road_between.md Part A, the approved "Use" files #009 to #017 of
APPROVED_VARIANTS.md):
  * The three founders' playable idles (`hero.kael.sheet.idle`, `hero.soren.sheet.idle`,
    `hero.chen-yue.sheet.idle`) fitted from cell 0 to the drawn height of their Stage 4 enemy
    idles (`enemy.kael|soren|chenyue.sheet.idle`: the same people, 315, 312 and 296 px). The
    files are `art/wayfarer-<id>-idle.webp`, because `art/kael-idle.webp` and its kin are the
    enemy sheets, which stay as they are.
  * Ren Qiao's idle (`enemy.renqiao.sheet.idle`) at 1.06 x Mountain's idle (314 px: tall and
    wiry) and the four racket roles' idles (`enemy.passtout|staffguide|cratelifter|whistle.
    sheet.idle`) at 1.0 (296 px), each from cell 0. The Crate Lifter's cell 0 is his crouch, so
    he is fitted from cell 3 (pointing ahead, standing) instead.
  * The cooperative truck (`vehicle.rb-truck.move`, 2 x 2 cells of 768 x 512, at 75 %) fitted by
    its widest cell (the pennant sways by 20 px) to 2.4 adult heights long (710 px): a cab-over
    truck with the cab roof just above an adult's head.

--lineup writes the cast line-up picture at draw scale (Mountain, the three founders each beside
their Stage 4 enemy idle, Ren Qiao, the four roles, the truck with Mountain beside it; a 296 px
guide line).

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

TRUCK_LONG = round(2.4 * MOUNTAIN_IDLE)
IDLE = "hero.mountain.s3.sheet.idle"

# (manifest key, source, output name, fit cell, the enemy idle whose drawn height it matches).
FOUNDERS = [
    ("hero.kael.sheet.idle", "heroes/kael/HERO-KAEL-IDLE.png", "wayfarer-kael-idle", 0, "enemy.kael.sheet.idle"),
    ("hero.soren.sheet.idle", "heroes/soren/HERO-SOREN-IDLE.png", "wayfarer-soren-idle", 0, "enemy.soren.sheet.idle"),
    ("hero.chen-yue.sheet.idle", "heroes/chenyue/HERO-CHEN-IDLE.png", "wayfarer-chen-yue-idle", 0, "enemy.chenyue.sheet.idle"),
]
# (manifest key, source, output name, fit cell, target px drawn).
STANDING = [
    ("enemy.renqiao.sheet.idle", "enemies/renqiao/ENM-RENQ-IDLE.png", "renqiao-idle", 0, round(1.06 * MOUNTAIN_IDLE)),
    ("enemy.passtout.sheet.idle", "enemies/passtout/ENM-PASSTOUT-IDLE.png", "passtout-idle", 0, MOUNTAIN_IDLE),
    ("enemy.staffguide.sheet.idle", "enemies/staffguide/ENM-STAFFGD-IDLE.png", "staffguide-idle", 0, MOUNTAIN_IDLE),
    ("enemy.cratelifter.sheet.idle", "enemies/cratelifter/ENM-CRATELFT-IDLE.png", "cratelifter-idle", 3, MOUNTAIN_IDLE),
    ("enemy.whistle.sheet.idle", "enemies/whistlespot/ENM-WHISTLE-IDLE.png", "whistle-idle", 0, MOUNTAIN_IDLE),
]
TRUCK = ("vehicle.rb-truck.move", "vehicles/VEH-RB-TRUCK-MOVE.png", "rb-truck-move")


def widest(entry: dict) -> int:
    cells = [c for c in entry["sheet"]["cells"] if c]
    return max(c["x1"] - c["x0"] for c in cells)


def import_anchors(base: Path, assets: dict) -> list[str]:
    prov = import_stage2.provenance
    missing: list[str] = []
    for key, rel, name, cell, twin in FOUNDERS:
        if not (base / rel).exists():
            missing.append(rel)
            continue
        target = round(stand_height(assets, twin))
        e = import_art.convert(base / rel, name)
        e["sheet"]["scale"] = fit(e, cell, target)
        print(f"{key}: cell {cell} {height(e, cell)} px, scale {e['sheet']['scale']} (target {target} px = {twin})")
        assets[key] = prov(e, rel)
    for key, rel, name, cell, target in STANDING:
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_art.convert(base / rel, name)
        e["sheet"]["scale"] = fit(e, cell, target)
        print(f"{key}: cell {cell} {height(e, cell)} px, scale {e['sheet']['scale']} (target {target} px)")
        assets[key] = prov(e, rel)
    key, rel, name = TRUCK
    if (base / rel).exists():
        e = import_stage2.grid_sheet(base / rel, name, 2, 2, False)
        wide = widest(e)
        e["sheet"]["scale"] = round(TRUCK_LONG / wide, 3)
        cells = [c for c in e["sheet"]["cells"] if c]
        tall = max(c["foot"] - c["y0"] for c in cells)
        k = e["sheet"]["scale"]
        print(f"{key}: {wide} px long -> {TRUCK_LONG} px, scale {k} ({round(tall * k)} px tall, {tall * k / MOUNTAIN_IDLE:.2f} adults)")
        assets[key] = prov(e, rel, edits="75 %")
    else:
        missing.append(rel)
    return missing


def lineup(assets: dict, out: Path) -> None:
    figs: list[tuple[str, Image.Image]] = [("Mountain", drawn(assets, IDLE))]
    for key, _, _, _, twin in FOUNDERS:
        figs.append((key.split(".")[1], drawn(assets, key)))
        figs.append((f"({twin.split('.')[1]} enemy)", drawn(assets, twin)))
    for key, _, _, cell, _ in STANDING:
        figs.append((key.split(".")[1], drawn(assets, key, cell)))
    truck = drawn(assets, TRUCK[0])
    pad = 24
    floor_y = 40 + max([f.height for _, f in figs] + [truck.height])
    man = drawn(assets, IDLE)
    w = sum(f.width for _, f in figs) + truck.width + man.width + pad * (len(figs) + 3)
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
    # The truck with Mountain standing at its cab (the roof just above his head).
    img.paste(truck, (x, floor_y - truck.height), truck)
    img.paste(man, (x + truck.width + 4, floor_y - man.height), man)
    d.text((x, floor_y + 8), f"truck {truck.width}px long, {truck.height}px tall", fill=(30, 30, 30))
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
