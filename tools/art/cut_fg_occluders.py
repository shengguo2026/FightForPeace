#!/usr/bin/env python3
"""Playtest M40b, second round (Guo 2026-12-29): "we have too many foreground occluders" (the
wooden pillar and balcony of the Atrium, the stone pillar and lantern of the Support Corridor);
"you can also clear pieces like these from Stage 7".

Takes the large hanging and wall pieces out of the Stage 7 and Stage 8 foreground layers: every
cut-out piece that reaches the top edge (pillars, columns, beams, balconies, lamp cords,
curtain rails), every piece that hangs free above the lower quarter (lamps and lanterns), and the
crumbs left beside them. Low pieces that stand on the bottom edge (shelves, lockers, desks,
crates) stay. The Atrium and the Support Corridor keep their leaves, planter and plant, so
they are cut by box in `import_stage8_m40b.py` (FG_CUTS) and skipped here.

Run after any re-import of these layers:  python3 tools/art/cut_fg_occluders.py
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / "apps/game/public/art"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
NOTE = "pillars, beams, lamps and lanterns taken out of the foreground by Claude (playtest M40b)"
SKIP = {"bg-s8-atrium-fg", "bg-s8-services-fg"}
CRUMB = 3000


def cut(path: Path) -> int:
    im = np.array(Image.open(path).convert("RGBA"))
    h = im.shape[0]
    lab, n = ndimage.label(im[:, :, 3] > 8)
    gone = 0
    for i, sl in enumerate(ndimage.find_objects(lab), start=1):
        if sl is None:
            continue
        top, bottom = sl[0].start, sl[0].stop
        area = int((lab[sl] == i).sum())
        hangs = bottom < h * 0.75
        if top == 0 or hangs or area < CRUMB:
            im[lab == i] = 0
            gone += 1
    Image.fromarray(im).save(path, "WEBP", quality=80, alpha_quality=85, method=6, exact=False)
    return gone


def main() -> None:
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    for key, entry in manifest["assets"].items():
        if not (key.startswith("bg.stage7.") or key.startswith("bg.stage8.")) or not key.endswith(".fg"):
            continue
        path = ART / Path(entry["url"]).name
        if path.stem in SKIP:
            continue
        print(f"{path.name}: {cut(path)} pieces out")
        p = entry.setdefault("provenance", {})
        if NOTE not in p.get("edits", ""):
            p["edits"] = f"{p['edits']}; {NOTE}" if p.get("edits") else NOTE
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
