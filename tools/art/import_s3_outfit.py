#!/usr/bin/env python3
"""M27: imports the heroes' approved Stage 3 outfit sheets (HERO-<X>-S3-*.png).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_s3_outfit.py ../pictures/FightForPeace [--new]

`--new` imports only twins the manifest does not have yet (2026-11-25: the Stage 3 revolver,
lance and support gun walks), leaving the approved ones as they are.

The Stage 3 weapon and horse sheets were drawn in the Stage 3 outfit, so a Stage 3 room
dresses every hero in it (SpritePicker.setOutfit('s3')). Each S3 sheet is a pose-for-pose
redraw of a Stage 1 or 2 sheet (APPROVED_VARIANTS.md #049-#186): for every hero asset whose
provenance names `<PREFIX>-<SUFFIX>.png`, the twin `<PREFIX>-S3-<SUFFIX>.png` is imported as
`hero.<id>.s3.<rest of the key>` with the same cell layout. Its draw scale is measured, not
guessed: the original's scale times the median ratio of the figure heights cell by cell, so
the hero keeps one size when the outfit changes. Sheets flagged at approval for a refit
(feet over the row line) are refitted like their originals.

M30 (campaign decision 6, the outfit matrix): the 2 x 2 bike sheets' S3 twins are imported the
same way (measured cells, no scale, like their originals), and `--base` imports the other
direction: the base-outfit twins `<PREFIX>-BASE-<SUFFIX>.png` of the Stage 3 weapon and horse
sheets (drawn in the Stage 3 outfit) as `hero.<id>.base.<rest of the key>`, which the sprite
picker draws when a hero wears the base outfit (SpritePicker.setOutfit('base')).

Other manifest entries are kept. Requires Pillow.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import size_fixes  # noqa: E402
import import_art  # noqa: E402
import import_stage2  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
HEROES = {"mountain": "HERO-MTN", "river": "HERO-RIV", "wind": "HERO-WND", "fire": "HERO-FIR"}
# Refits noted at approval (#050, #119, #159), keyed by the output name.
REFIT = {"mountain-s3-anchor-hook": 0.9, "wind-s3-idle": 0.92, "fire-s3-ember-knee": 0.95}


def heights(cells: list) -> list[float | None]:
    return [None if c is None else c["foot"] - c["y0"] for c in cells]


def measured_scale(orig: dict, twin: dict) -> float:
    a, b = heights(orig["cells"]), heights(twin["cells"])
    ratios = sorted(x / y for x, y in zip(a, b) if x and y)
    base = orig.get("scale", 1.0)
    if not ratios:
        return base
    return round(base * ratios[len(ratios) // 2], 3)


def stage1_source(hero: str, prefix: str, key: str) -> str:
    """The Stage 1 importer records no provenance: its file names follow from the key."""
    rest = key[len(f"hero.{hero}.") :]
    if rest.startswith("sheet.") and rest[6:] in import_art.HERO_COMMON:
        stem = f"{prefix}-{import_art.HERO_COMMON[rest[6:]]}"
    elif rest.startswith("pose."):
        stem = f"{prefix}-{rest.split('.')[-1].upper()}"
    else:
        return ""
    return f"heroes/{hero}/{import_art.APPROVED.get(stem, stem + '.png')}"


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if len(args) != 1:
        raise SystemExit(__doc__)
    new_only = "--new" in sys.argv[1:]
    # M30: `--base` imports the base-outfit twins of the Stage 3 sheets instead.
    tag, ns = ("BASE", "base") if "--base" in sys.argv[1:] else ("S3", "s3")
    base = Path(args[0]).resolve()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    import_art.REFIT.update(REFIT)
    done: list[str] = []
    for hero, prefix in HEROES.items():
        for key, entry in sorted(assets.items()):
            if not key.startswith(f"hero.{hero}.") or re.match(rf"hero\.{hero}\.(s3|base)\.", key):
                continue
            src = (entry.get("provenance") or {}).get("source", "")
            # Stage 1 sheets record no provenance; they are drawn in the base outfit already.
            if not src and ns == "base":
                continue
            src = src or stage1_source(hero, prefix, key)
            sheet = entry.get("sheet")
            m = re.fullmatch(rf"heroes/{hero}/{prefix}-(.+?)(?:_v\d+)?\.png", src)
            grid = (sheet or {}).get("cols"), (sheet or {}).get("rows")
            if not m or grid not in ((3, 2), (2, 2)):
                continue
            suffix = m.group(1)
            if ns == "base":
                # A Stage 3 redraw saved beside its Stage 2 namesake (`STAFF-WALK-v2`): its
                # base twin carries the plain name.
                suffix = re.sub(r"-v\d+$", "", suffix)
            if suffix.startswith(("S3-", "BASE-")):
                continue
            twin_src = base / f"heroes/{hero}" / f"{prefix}-{tag}-{suffix}.png"
            if not twin_src.exists():
                continue
            rest = key[len(f"hero.{hero}.") :]
            if new_only and f"hero.{hero}.{ns}.{rest}" in assets:
                continue
            name = f"{hero}-{ns}-{rest.split('.')[-1]}"
            if grid == (2, 2):
                # The mounted 2 x 2 grids (bikes, horses): 75 %, no scale, like the originals.
                twin = import_stage2.grid_sheet(twin_src, name, 2, 2, False)
            else:
                # Guo 2026-12-13 (M33b): a twin of a widened sheet (the hookstaff) is widened
                # too; on the plain grid a piece of the next pose showed beside the hero.
                twin = import_art.convert(twin_src, name, wide="w" in sheet)
                twin["sheet"]["scale"] = measured_scale(sheet, twin["sheet"])
            assets[f"hero.{hero}.{ns}.{rest}"] = import_stage2.provenance(
                twin, f"heroes/{hero}/{twin_src.name}", edits="75 %" if grid == (2, 2) else None
            )
            done.append(f"{hero}.{ns}.{rest} {twin['sheet'].get('scale', '-')}")
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    print("\n".join(done))
    print(len(done), "sheets")


if __name__ == "__main__":
    main()
