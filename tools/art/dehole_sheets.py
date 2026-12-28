#!/usr/bin/env python3
"""Key out the enclosed white background patches left inside cut-out hero sheets.

Guo 2026-12-28 (M39e playtest): River's Short Automatic sheet showed a white border and white
patches. `defringe_env.py` recolours the light rim round the silhouette, but the background the
picture was cut from also survives where it is enclosed by the figure: between an arm and the
gun, behind the neck under the hair. These patches are pure white and flat (darkest channel at
least LIGHT, spread below GREY), unlike cuffs, collars and eye whites, which are off-white or
smaller than MIN_PX. Each such patch, and the light pixels within RING px round it, becomes
transparent; the sheet's cells, boxes and feet do not change.

Usage: python3 tools/art/dehole_sheets.py [--check] name.webp ...
Run --check first and look at what it would cut on each sheet: Wind's light leg piping and River's
base collar match the colour test too, so those sheets were left out (M39e: run on the Chen Yue,
Kael and Soren auto sheets and River's Stage 3 auto and auto-walk).
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

REPO = Path(__file__).resolve().parents[2]
ART = REPO / "apps/game/public/art"
MANIFEST = REPO / "packages/platform/src/assets/manifest.json"
SHEET_Q, SHEET_AQ = 88, 90  # import_art.convert's sheet settings

LIGHT = 232
GREY = 14
MIN_PX = 15
RING = 2
RING_LIGHT = 185
NOTE = "enclosed white background patches keyed out by Claude (dehole_sheets)"


def dehole(img: Image.Image) -> tuple[Image.Image, int]:
    a = np.asarray(img.convert("RGBA")).copy()
    lo = a[..., :3].min(axis=2).astype(int)
    hi = a[..., :3].max(axis=2).astype(int)
    patch = (a[..., 3] > 0) & (lo >= LIGHT) & (hi - lo < GREY)
    lab, n = ndimage.label(patch)
    if n == 0:
        return img, 0
    sizes = ndimage.sum(patch, lab, range(1, n + 1))
    keep = np.zeros(n + 1, bool)
    keep[1:] = sizes >= MIN_PX
    holes = keep[lab]
    grown = ndimage.binary_dilation(holes, iterations=RING)
    ring = grown & ~holes & (lo >= RING_LIGHT) & (hi - lo < 40)
    cut = holes | ring
    a[cut, 3] = 0
    return Image.fromarray(a, "RGBA"), int(cut.sum())


def main(argv: list[str]) -> None:
    check = "--check" in argv
    names = [n for n in argv if not n.startswith("--")]
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    by_url = {v["url"]: v for v in manifest["assets"].values()}
    for name in names:
        path = ART / name
        out, n = dehole(Image.open(path))
        print(f"{path.stem}: {n} px keyed out")
        if check or n == 0:
            continue
        out.save(path, "WEBP", quality=SHEET_Q, alpha_quality=SHEET_AQ, method=6)
        prov = by_url.get(f"art/{name}", {}).get("provenance")
        if prov is not None and NOTE not in prov.get("edits", ""):
            prov["edits"] = f"{prov['edits']}; {NOTE}" if prov.get("edits") else NOTE
    if not check:
        MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main(sys.argv[1:])
