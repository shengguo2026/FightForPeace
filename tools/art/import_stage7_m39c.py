#!/usr/bin/env python3
"""M39c: imports Stage 7 art batches B2 and B4 for the corridor, the cleanup crew and the Forum
in the M39 Lab rooms (M39c plan, "Art"; lessons W2, AD1, AE1, AL3). Batch B7 (the cargo bike's
states, the courier bike, the freight cart, the pallet lift and the van) came in with M39b
(`import_stage7_m39b.py`, MACHINES) and is only checked here.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage7_m39c.py ../pictures/FightForPeace [--lineup=docs/art/m39c-lineup.png]

What it does (codex_prompts_stage7.md Part B, the approved "Use" files #063 to #117 and #132 to
#166 of APPROVED_VARIANTS.md; the `_flow` originals are not used):
  * B2: the Council cargo bike for all fourteen playable looks (spec §25.2): CBIKE-RIDE (#021,
    imported in M39a), -ACTION, -DEFENSE and -STABILITY, 2 x 2 mounted grids at 75 % like the
    anchor (every sheet was refit to the anchor's 560 px bike with the wheels on y=471). The four
    village heroes' Stage 3 outfit is `hero.<id>.s3.sheet.cbike-<sheet>`, their base outfit and
    the six single-outfit looks `hero.<id>.sheet.cbike-<sheet>`.
  * B4: every role's 3 x 2 sheets (`enemy.<kit>.sheet.<sheet>`) at its M39a idle's scale (W2:
    each sheet was drawn to its anchor's figure size, so none is refitted by height; the upright
    cells' ratio to the idle is printed for the line-up check). The courier's credential transfer
    is a 2 x 2 mounted grid at 75 % (`enemy.credcourier.sheet.transfer`), his hit and walk are
    3 x 2 on foot at the scale of the Stage 6 courier's walk (he has no standing idle).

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
import import_art  # noqa: E402
import import_stage2  # noqa: E402
from import_medicineroad import MOUNTAIN_IDLE, drawn, height, fit  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
prov = import_stage2.provenance

# hero id -> (folder, file prefix, has a separate base outfit).
LOOKS: dict[str, tuple[str, str, bool]] = {
    "mountain": ("mountain", "HERO-MTN", True),
    "river": ("river", "HERO-RIV", True),
    "wind": ("wind", "HERO-WND", True),
    "fire": ("fire", "HERO-FIR", True),
    "lin-lan": ("linlan", "HERO-LIN", False),
    "young-sheng-guo": ("sheng", "HERO-SHG", False),
    "liang-zhen": ("liang", "HERO-LZ", False),
    "kael": ("kael", "HERO-KAEL", False),
    "soren": ("soren", "HERO-SOREN", False),
    "chen-yue": ("chenyue", "HERO-CHEN", False),
}
CBIKE = ["RIDE", "ACTION", "DEFENSE", "STABILITY"]

# kit -> (folder, file prefix, 3 x 2 sheets).
ROLES: dict[str, tuple[str, str, list[str]]] = {
    "suppressor": ("suppressor", "ENM-SUPPR", ["ATTACK", "AIM", "CHANNEL", "HIT", "WALK", "FLEE", "HIT-UNARMED", "FLEE-UNARMED"]),
    "grabber": ("grabber", "ENM-GRABBER", ["ATTACK", "CHANNEL", "HIT", "WALK", "FLEE"]),
    "escort": ("escort", "ENM-ESCORT", ["ATTACK", "GUARD", "SCREEN", "HIT", "WALK", "FLEE"]),
    "disabler": ("disabler", "ENM-DISABLER", ["ATTACK", "CHANNEL", "HIT", "WALK", "FLEE"]),
    "eraser": ("eraser", "ENM-ERASER", ["ATTACK", "CHANNEL", "HIT", "WALK", "FLEE"]),
    "cntrcpt": ("cntrcpt", "ENM-CNTRCPT", ["ATTACK", "COMMAND", "HIT", "WALK", "FLEE"]),
}
COURIER_FOOT = ["WALK", "HIT"]
COURIER_RIDE = "enemy.credcourier.sheet.ride"
# The upright cell of each sheet the scale check reads.
CHECK_CELL = {"ATTACK": 0, "AIM": 0, "CHANNEL": 0, "GUARD": 0, "SCREEN": 0, "COMMAND": 0, "HIT": 0, "WALK": 0, "FLEE": 0, "HIT-UNARMED": 0, "FLEE-UNARMED": 0}
B7 = ["vehicle.s7-cbike.states", "vehicle.s7-credbike.states", "vehicle.s7-cart.loop", "vehicle.s7-lift.states", "vehicle.s7-van.states"]


# The Road Between founders' files carry a wayfarer- name (lesson AQ1).
WAYFARERS = ("kael", "soren", "chen-yue")


def name_of(key: str) -> str:
    name = key.replace("enemy.", "").replace("hero.", "").replace(".sheet.", "-").replace(".", "-")
    return f"wayfarer-{name}" if key.split(".")[1] in WAYFARERS and key.startswith("hero.") else name


def import_m39c(base: Path, assets: dict) -> list[str]:
    missing: list[str] = []
    for hero, (folder, prefix, twin) in LOOKS.items():
        outfits = [("s3", prefix), ("base", f"{prefix}-BASE")] if twin else [("one", prefix)]
        for outfit, stem in outfits:
            for sheet in CBIKE:
                key = f"hero.{hero}.{'s3.' if outfit == 's3' else ''}sheet.cbike-{sheet.lower()}"
                if key == "hero.mountain.s3.sheet.cbike-ride" and key in assets:
                    continue  # the M39a anchor
                rel = f"heroes/{folder}/{stem}-CBIKE-{sheet}.png"
                if not (base / rel).exists():
                    missing.append(rel)
                    continue
                e = import_stage2.grid_sheet(base / rel, name_of(key), 2, 2, False)
                assets[key] = prov(e, rel, tool="Google Flow", edits="refit by Claude; 75 %")
    for kit, (folder, prefix, sheets) in ROLES.items():
        idle_key = f"enemy.{kit}.sheet.idle"
        scale = assets[idle_key]["sheet"].get("scale", 1)
        idle = height(assets[idle_key], 0) * scale
        for suffix in sheets:
            rel = f"enemies/{folder}/{prefix}-{suffix}.png"
            if not (base / rel).exists():
                missing.append(rel)
                continue
            key = f"enemy.{kit}.sheet.{suffix.lower()}"
            e = import_art.convert(base / rel, name_of(key))
            e["sheet"]["scale"] = scale
            cell = CHECK_CELL.get(suffix, 0)
            ratio = height(e, cell) * scale / idle
            note = "" if abs(ratio - 1) <= 0.03 else " (not upright: compare in the line-up)"
            print(f"{key}: cell {cell} at the idle's scale {ratio:.3f} x idle{note}")
            assets[key] = prov(e, rel, tool="Google Flow", edits="refit by Claude")
    # The credential courier: the transfer from the saddle (2 x 2 at 75 %), then on foot.
    rel = "enemies/credcourier/ENM-CREDCOUR-TRANSFER.png"
    if (base / rel).exists():
        key = "enemy.credcourier.sheet.transfer"
        assets[key] = prov(import_stage2.grid_sheet(base / rel, name_of(key), 2, 2, False), rel, tool="Google Flow", edits="refit by Claude; 75 %")
    else:
        missing.append(rel)
    for suffix in COURIER_FOOT:
        rel = f"enemies/credcourier/ENM-CREDCOUR-{suffix}.png"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        key = f"enemy.credcourier.sheet.{suffix.lower()}"
        e = import_art.convert(base / rel, name_of(key))
        # No standing idle: the walk's upright cell is fitted to an adult (296 px) and the hit
        # sheet takes the walk's scale (both drawn to one figure size, W2).
        if suffix == "WALK":
            e["sheet"]["scale"] = fit(e, 0, MOUNTAIN_IDLE)
        else:
            walk = assets.get("enemy.credcourier.sheet.walk")
            e["sheet"]["scale"] = walk["sheet"]["scale"] if walk else fit(e, 0, MOUNTAIN_IDLE)
        print(f"{key}: scale {e['sheet']['scale']}")
        assets[key] = prov(e, rel, tool="Google Flow", edits="refit by Claude")
    for key in B7:
        if key not in assets:
            missing.append(key)
    return missing


def lineup(assets: dict, out: Path) -> None:
    rows: list[list[tuple[str, Image.Image]]] = []
    for kit, (_, _, sheets) in ROLES.items():
        row = [(kit, drawn(assets, f"enemy.{kit}.sheet.idle"))]
        for suffix in sheets:
            k = f"enemy.{kit}.sheet.{suffix.lower()}"
            if k in assets:
                row.append((suffix.lower(), drawn(assets, k, CHECK_CELL.get(suffix, 0))))
        rows.append(row)
    cour = [("courier ride", drawn(assets, COURIER_RIDE))]
    for k in ("enemy.credcourier.sheet.transfer", "enemy.credcourier.sheet.walk", "enemy.credcourier.sheet.hit"):
        if k in assets:
            cour.append((k.split(".")[-1], drawn(assets, k)))
    cour.append(("mtn idle", drawn(assets, "hero.mountain.s3.sheet.idle")))
    rows.append(cour)
    looks = []
    for hero, (_, _, twin) in LOOKS.items():
        for s3 in ([True, False] if twin else [False]):
            k = f"hero.{hero}.{'s3.' if s3 else ''}sheet.cbike-ride"
            if k in assets:
                looks.append((f"{hero}{' s3' if s3 else ''}", drawn(assets, k)))
    half = (len(looks) + 1) // 2
    rows.append(looks[:half])
    rows.append(looks[half:])
    mtn = [(f"mtn {s}", drawn(assets, f"hero.mountain.s3.sheet.cbike-{s}", c)) for s, c in (("action", 0), ("defense", 0), ("stability", 2), ("stability", 3))]
    rows.append(mtn + [(k.split(".")[1], drawn(assets, k)) for k in B7 if k in assets])
    pad = 24
    heights = [max(f.height for _, f in r) + 40 for r in rows]
    w = max(sum(f.width for _, f in r) + pad * (len(r) + 1) for r in rows)
    img = Image.new("RGB", (w, sum(heights) + 20), (236, 232, 222))
    d = ImageDraw.Draw(img)
    y = 10
    for r, h in zip(rows, heights):
        floor_y = y + h - 30
        d.line([(0, floor_y), (w, floor_y)], fill=(90, 90, 90), width=2)
        d.line([(0, floor_y - MOUNTAIN_IDLE), (w, floor_y - MOUNTAIN_IDLE)], fill=(200, 80, 60), width=1)
        x = pad
        for n, f in r:
            img.paste(f, (x, floor_y - f.height), f)
            d.text((x, floor_y + 6), f"{n} {f.width}x{f.height}", fill=(30, 30, 30))
            x += f.width + pad
        y += h
    img.save(out)
    print(f"line-up: {out} ({img.width}x{img.height})")


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    out = next((a.split("=", 1)[1] for a in sys.argv[1:] if a.startswith("--lineup=")), None)
    base = Path(args[0]).resolve()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    missing = import_m39c(base, assets)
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
