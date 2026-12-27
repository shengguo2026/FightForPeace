#!/usr/bin/env python3
"""M38d: imports The Road Between's interface art (spec 1.0 §9, §13; M38d plan "Content").

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_roadbetween_m38d.py ../pictures/FightForPeace

What it does (APPROVED_VARIANTS.md #239-#248 "Use" files; the `_flow` originals are not used):
  * the HUD icon sheets UI-RB-ICONS-CARAVAN and UI-RB-ICONS-CONDUCT (3 x 2 cells),
  * the four achievement medallions UI-RB-ACH (2 x 2),
  * the text-free Three Paths emblem UI-BADGE-THREE-PATHS,
  * the three Museum renders (logbook, Ren Qiao's staff, the returned fee pouches),
  * Kael's two Coming-soon outfit previews (Road Guard, Chosen Road)
  -> art/shell/*.webp. The key art came with M38a (import_roadbetween_media.py).

Requires Pillow.
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "apps/game/public/art/shell"

# (source, output name, width, quality).
SHELL = [
    ("ui/UI-RB-ICONS-CARAVAN.png", "icons-rb-caravan", 768, 88),
    ("ui/UI-RB-ICONS-CONDUCT.png", "icons-rb-conduct", 768, 88),
    ("ui/UI-RB-ACH.png", "icons-ach-rb", 768, 88),
    ("ui/UI-BADGE-THREE-PATHS.png", "badge-three-paths", 256, 90),
    ("ui/UI-RB-MUSEUM-LOGBOOK.png", "artifact-rb-logbook", 512, 88),
    ("ui/UI-RB-MUSEUM-STAFF.png", "artifact-rb-staff", 512, 88),
    ("ui/UI-RB-MUSEUM-POUCHES.png", "artifact-rb-pouches", 512, 88),
    # Store art follows `outfit-<hero>-<store slug>` (Store.tsx OUTFIT_ART).
    ("heroes/kael/HERO-KAEL-OUTFIT-S4-ROADGUARD.png", "outfit-kael-road-guard", 384, 88),
    ("heroes/kael/HERO-KAEL-OUTFIT-S4-CHOSENROAD.png", "outfit-kael-chosen-road", 384, 88),
]


def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    base = Path(sys.argv[1]).resolve()
    missing: list[str] = []
    for rel, name, width, quality in SHELL:
        src = base / rel
        if not src.exists():
            missing.append(rel)
            continue
        im = Image.open(src)
        im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        im.save(OUT / f"{name}.webp", "WEBP", quality=quality, method=6)
        print(f"art/shell/{name}.webp {(OUT / f'{name}.webp').stat().st_size // 1024} KB")
    if missing:
        print("missing:", ", ".join(missing))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
