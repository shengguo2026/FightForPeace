#!/usr/bin/env python3
"""M40e: imports Stage 8 art batch B2 for Rhea Calder, the final boss (M40e plan, "Art"; lessons
W2, AW5, AW6, AX1, AX5).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage8_m40e.py ../pictures/FightForPeace [--lineup=docs/art/m40e-lineup.png]

What it does (codex_prompts_stage8.md Batch B2, the approved "Use" files of APPROVED_VARIANTS.md;
the `_flow` originals are not used):
  * Rhea Calder's 3 x 2 sheets (`enemy.rhea.sheet.<sheet>`) at her M40a idle's scale. Every B2
    sheet was refit by Claude so the standing figure is about 400 px with the feet on y=471, as
    the idle was (W2, AX1: measured against the idle pose by pose; the upright cell's ratio to the
    idle is printed for the line-up check), so each takes the idle's scale.
  * Her portrait and expressions as 3 x 2 cards at 75 % for the dialogue cards (the portrait is a
    single 1024 px bust, imported as a 1 x 1 card).
  * The four layers of the command floor and the leadership chamber (`bg.stage8.<place>.<layer>`)
    for the M40e Lab rooms, their mid-layer objects grounded as in M40d.
  * Every new picture is added to tools/art/stage8_targets.txt and run through defringe_env.py
    (AW5: no imported cut-out keeps its light rim).

Low poses get their cellScale in size_fixes.py (AW6; this script prints the measured suggestion).
Other manifest entries are kept. Requires Pillow and numpy.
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
from import_medicineroad import MOUNTAIN_IDLE, drawn, height  # noqa: E402
import import_stage8_m40d as m40d  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
TARGETS = ROOT / "tools/art/stage8_targets.txt"
prov = import_stage2.provenance

IDLE = "enemy.rhea.sheet.idle"
# (file suffix, tool): #090, #091 and #104 are Codex sheets; the rest Google Flow refits.
SHEETS = [
    ("WALK", "Codex"),
    ("BATON-WALK", "Codex"),
    ("VECTOR-A", "Google Flow"),
    ("VECTOR-B", "Google Flow"),
    ("VECTOR-AIR", "Google Flow"),
    ("COUNTER", "Google Flow"),
    ("GEAR-BREAK", "Google Flow"),
    ("BATON-DRAW", "Google Flow"),
    ("BATON-A", "Google Flow"),
    ("BATON-B", "Google Flow"),
    ("LASTORDER", "Google Flow"),
    ("GRAB", "Google Flow"),
    ("HIT", "Google Flow"),
    ("CUSTODY", "Google Flow"),
    ("CUSTODY-WALK", "Codex"),
]
# 75 % grids (no ground line: busts and faces).
CARDS = {
    "enemy.rhea.sheet.portrait": ("enemies/rhea/ENM-RHEA-PORTRAIT.png", 1, 1),
    "enemy.rhea.sheet.expressions": ("enemies/rhea/ENM-RHEA-EXPRESSIONS.png", 3, 2),
}
# The upright cell of each sheet the scale check reads.
CHECK_CELL = {
    "VECTOR-AIR": 4,
    "COUNTER": 0,
    "GEAR-BREAK": 1,
    "BATON-DRAW": 1,
    "BATON-A": 5,
    "BATON-B": 5,
    "LASTORDER": 2,
    "GRAB": 2,
    "HIT": 0,
    "CUSTODY": 5,
}
# AW6 targets as a share of Rhea's standing height: kneeling 0.72, on the floor 0.5.
LOW = {
    "VECTOR-B": {4: 0.72},
    "GEAR-BREAK": {4: 0.72},
    "HIT": {2: 0.5, 3: 0.72, 4: 0.72, 5: 0.72},
    "CUSTODY": {0: 0.72, 1: 0.72, 2: 0.72},
}


def key_of(suffix: str) -> str:
    return f"enemy.rhea.sheet.{suffix.lower()}"


def name_of(key: str) -> str:
    return key.replace("enemy.", "").replace(".sheet.", "-").replace(".", "-")


def import_m40e(base: Path, assets: dict) -> tuple[list[str], list[str]]:
    missing: list[str] = []
    names: list[str] = []
    scale = assets[IDLE]["sheet"].get("scale", 1)
    idle = height(assets[IDLE], 0) * scale
    for suffix, tool in SHEETS:
        rel = f"enemies/rhea/ENM-RHEA-{suffix}.png"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        key = key_of(suffix)
        e = import_art.convert(base / rel, name_of(key))
        e["sheet"]["scale"] = scale
        cell = CHECK_CELL.get(suffix, 0)
        ratio = height(e, cell) * scale / idle
        note = "" if abs(ratio - 1) <= 0.05 else " (not upright: compare in the line-up)"
        print(f"{key}: cell {cell} at the idle's scale {ratio:.3f} x idle{note}")
        if suffix in LOW:
            fix = [1.0] * 6
            for c, share in LOW[suffix].items():
                fix[c] = round(min(1.0, share * idle / max(1, height(e, c) * scale)), 3)
            print(f"  suggested cellScale {fix}")
        assets[key] = prov(e, rel, tool=tool, edits="refit by Claude; at the idle's scale")
        names.append(name_of(key))
    for key, (rel, cols, rows) in CARDS.items():
        if not (base / rel).exists():
            missing.append(rel)
            continue
        assets[key] = prov(import_stage2.grid_sheet(base / rel, name_of(key), cols, rows, False), rel, tool="Google Flow", edits="75 %")
        names.append(name_of(key))
    return missing, names


PLACES = {"cmdfloor": "CMDFLOOR", "chamber": "CHAMBER"}


def import_places(base: Path, assets: dict) -> list[str]:
    m40d.PLACES = PLACES
    return m40d.import_backdrops(base, assets)


def defringe(names: list[str]) -> None:
    have = [n for n in TARGETS.read_text(encoding="utf-8").split() if n]
    TARGETS.write_text("\n".join(sorted(set(have) | set(names))) + "\n", encoding="utf-8")
    subprocess.run([sys.executable, str(ROOT / "tools/art/defringe_env.py"), *(f"{n}.webp" for n in names)], cwd=ROOT, check=True)


def lineup(assets: dict, out: Path) -> None:
    rows: list[list[tuple[str, Image.Image]]] = []
    mtn = ("mtn idle", drawn(assets, "hero.mountain.s3.sheet.idle"))
    names = [s for s, _ in SHEETS]
    for chunk in (names[:7], names[7:]):
        row = [mtn, ("rhea idle", drawn(assets, IDLE))]
        for suffix in chunk:
            if key_of(suffix) in assets:
                row.append((suffix.lower(), drawn(assets, key_of(suffix), CHECK_CELL.get(suffix, 0))))
        rows.append(row)
    row = [mtn]
    for suffix, cells in LOW.items():
        for c in cells:
            if key_of(suffix) in assets:
                row.append((f"{suffix.lower()} {c}", drawn(assets, key_of(suffix), c)))
    rows.append(row)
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
    missing, names = import_m40e(base, assets)
    missing += import_places(base, assets)
    names += [f"bg-s8-{p}-{l}" for p in PLACES for l in ("mid", "fg")]
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    defringe(names)
    grounded = json.loads(MANIFEST.read_text(encoding="utf-8"))
    m40d.PLACES = PLACES
    m40d.ground_objects(grounded["assets"])
    MANIFEST.write_text(json.dumps(grounded, indent=1) + "\n", encoding="utf-8")
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    if out:
        lineup(json.loads(MANIFEST.read_text(encoding="utf-8"))["assets"], Path(out))
    if missing:
        print("missing:", ", ".join(missing))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
