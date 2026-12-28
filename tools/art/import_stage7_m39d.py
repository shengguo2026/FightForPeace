#!/usr/bin/env python3
"""M39d: imports Stage 7 art batch B3 for Silas Kern and the reveal's dossier portraits (M39d plan,
"Art"; lessons W2, AW5, AW6).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage7_m39d.py ../pictures/FightForPeace [--lineup=docs/art/m39d-lineup.png]

What it does (codex_prompts_stage7.md Part B, the approved "Use" files of APPROVED_VARIANTS.md;
the `_flow` originals are not used):
  * B3: Silas Kern's 3 x 2 sheets (`enemy.silas.sheet.<sheet>`) at his M39a idle's scale (W2: each
    sheet was refit by Claude to the idle's figure size, so none is refitted by height; the upright
    cell's ratio to the idle is printed for the line-up check). His portrait and expressions are
    imported as 3 x 2 sheets at 75 % for the dialogue cards.
  * #180 NPC-S7-CIRCLE-PORTRAITS: the reveal's dossier portraits, a 3 x 2 grid at 75 % (top row
    front, bottom row profile; Han Weiming, Rhea Calder, Damon Kess) as `npc.s7-circle-portraits`.
  * Every new picture is added to tools/art/stage7_targets.txt and run through defringe_env.py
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

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
TARGETS = ROOT / "tools/art/stage7_targets.txt"
prov = import_stage2.provenance

IDLE = "enemy.silas.sheet.idle"
SHEETS = [
    "WALK", "WALK-CLOSED", "SHIELD-A", "SHIELD-B", "SHIELD-BREAK", "EMITTERS", "REDACTION",
    "CLOSEDFILE", "GUARD", "HIT", "CUSTODY", "CUSTODY-WALK",
]
# 75 % grids (no ground line: busts and faces).
CARDS = {
    "enemy.silas.sheet.expressions": ("enemies/silas/ENM-SILAS-EXPRESSIONS.png", 3, 2),
    "npc.s7-circle-portraits": ("npcs/NPC-S7-CIRCLE-PORTRAITS.png", 3, 2),
}
# The upright cell of each sheet the scale check reads.
CHECK_CELL = {"CUSTODY": 3, "HIT": 5}
# The B3 sheets were drawn about 9 % larger than the M39a idle: their upright cells (EMITTERS 0,
# REDACTION 0, CUSTODY 3) measure 1.100, 1.087 and 1.097 x idle at its scale. Every sheet takes
# the idle's scale divided by their mean, so Silas keeps one figure size in every pose (W2).
DRAWN = 1.095
# AW6 targets as a share of Silas's standing height: kneeling 0.72, seated 0.58.
LOW = {
    "EMITTERS": {1: 0.72},
    "HIT": {3: 0.72, 4: 0.72},
    "CUSTODY": {0: 0.58, 1: 0.58, 2: 0.58},
}


def key_of(suffix: str) -> str:
    return f"enemy.silas.sheet.{suffix.lower()}"


def name_of(key: str) -> str:
    return key.replace("enemy.", "").replace(".sheet.", "-").replace(".", "-")


def import_m39d(base: Path, assets: dict) -> tuple[list[str], list[str]]:
    missing: list[str] = []
    names: list[str] = []
    idle_scale = assets[IDLE]["sheet"].get("scale", 1)
    idle = height(assets[IDLE], 0) * idle_scale
    scale = round(idle_scale / DRAWN, 3)
    for suffix in SHEETS:
        rel = f"enemies/silas/ENM-SILAS-{suffix}.png"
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
        assets[key] = prov(e, rel, tool="Google Flow", edits=f"refit by Claude; scale idle / {DRAWN}")
        names.append(name_of(key))
    for key, (rel, cols, rows) in CARDS.items():
        if not (base / rel).exists():
            missing.append(rel)
            continue
        assets[key] = prov(import_stage2.grid_sheet(base / rel, name_of(key), cols, rows, False), rel, tool="Google Flow", edits="75 %")
        names.append(name_of(key))
    return missing, names


def defringe(names: list[str]) -> None:
    have = [n for n in TARGETS.read_text(encoding="utf-8").split() if n]
    TARGETS.write_text("\n".join(sorted(set(have) | set(names))) + "\n", encoding="utf-8")
    subprocess.run([sys.executable, str(ROOT / "tools/art/defringe_env.py"), *(f"{n}.webp" for n in names)], cwd=ROOT, check=True)


def lineup(assets: dict, out: Path) -> None:
    rows: list[list[tuple[str, Image.Image]]] = []
    mtn = ("mtn idle", drawn(assets, "hero.mountain.s3.sheet.idle"))
    row = [mtn, ("silas idle", drawn(assets, IDLE))]
    for suffix in SHEETS[:6]:
        if key_of(suffix) in assets:
            row.append((suffix.lower(), drawn(assets, key_of(suffix), CHECK_CELL.get(suffix, 0))))
    rows.append(row)
    row = [mtn]
    for suffix in SHEETS[6:]:
        if key_of(suffix) in assets:
            row.append((suffix.lower(), drawn(assets, key_of(suffix), CHECK_CELL.get(suffix, 0))))
    rows.append(row)
    row = [mtn]
    for suffix, cells in LOW.items():
        for c in cells:
            if key_of(suffix) in assets:
                row.append((f"{suffix.lower()} {c}", drawn(assets, key_of(suffix), c)))
    rows.append(row)
    if "npc.s7-circle-portraits" in assets:
        rows.append([(f"dossier {c}", drawn(assets, "npc.s7-circle-portraits", c)) for c in range(6)])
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
    missing, names = import_m39d(base, assets)
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    defringe(names)
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    if out:
        lineup(json.loads(MANIFEST.read_text(encoding="utf-8"))["assets"], Path(out))
    if missing:
        print("missing:", ", ".join(missing))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
