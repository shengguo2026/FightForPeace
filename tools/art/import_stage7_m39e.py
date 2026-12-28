#!/usr/bin/env python3
"""M39e: imports the Stage 7 effects, interface art, key art and outfit previews (Batches B9, B11, B12).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage7_m39e.py ../pictures/FightForPeace

What it does (APPROVED_VARIANTS.md "Use" files only; the `_flow` originals are not used):
  * B9: the two effect sheets (`VFX-S7-SHEET` #196, `VFX-S7-ROBOT` #197, 3x2 cells of 512) ->
    `prop.s7-vfx` and `prop.s7-robot-vfx` (art/prop-s7-vfx.webp, art/prop-s7-robot-vfx.webp).
  * B11: the three HUD icon sheets, the markers, the two achievement sheets, the Three Linked Keys
    emblem, the three Museum pictures and the stage-select key art (`KEYART-S7-TITLE`) ->
    art/shell/*.webp.
  * B12: the sixteen Wardrobe previews (the Evidence and Witness-Protection Outfit and the Yunzhou
    Cooperative Formal Attire of the four village heroes, Kael, Soren, Chen Yue and Lin Lan) ->
    art/shell/outfit-<hero>-<slug>.webp.

Every cut-out picture (everything but the key art) gets the defringe pass of
`tools/art/defringe_env.py` before it is written (lesson AW5: no light border on a dark floor or
panel), and its provenance says so. Other manifest entries are kept. Requires Pillow and numpy.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import defringe_env  # noqa: E402
import import_stage2  # noqa: E402  (provenance, grid sheets)
import size_fixes  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "apps/game/public"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
NOTE = defringe_env.NOTE

# Shell pictures: (source, output name, width, quality).
SHELL = [
    ("ui/KEYART-S7-TITLE.png", "keyart-s7", 1536, 82),
    ("ui/UI-BADGE-THREE-KEYS.png", "badge-three-keys", 256, 90),
    ("ui/UI-S7-ACH-A.png", "icons-ach-s7-a", 768, 88),
    ("ui/UI-S7-ACH-B.png", "icons-ach-s7-b", 768, 88),
    ("ui/UI-S7-ICONS-EVIDENCE.png", "icons-s7-evidence", 768, 88),
    ("ui/UI-S7-ICONS-WITNESS.png", "icons-s7-witness", 768, 88),
    ("ui/UI-S7-ICONS-ROBOT.png", "icons-s7-robot", 768, 88),
    ("ui/UI-S7-MARKERS.png", "icons-s7-markers", 768, 88),
    ("ui/UI-S7-MUSEUM-EXHIBIT.png", "artifact-stage7-public-history", 512, 88),
    ("ui/UI-S7-MUSEUM-GALLERY.png", "artifact-stage7-accountability-gallery", 512, 88),
    ("ui/UI-S7-MUSEUM-LEDGERS.png", "artifact-stage7-three-ledgers", 512, 88),
]
# Hero id -> (pictures folder, file code).
HEROES = {
    "mountain": ("mountain", "MTN"),
    "river": ("river", "RIV"),
    "wind": ("wind", "WND"),
    "fire": ("fire", "FIR"),
    "kael": ("kael", "KAEL"),
    "soren": ("soren", "SOREN"),
    "chen-yue": ("chenyue", "CHEN"),
    "lin-lan": ("linlan", "LIN"),
}
# Store art follows `outfit-<hero>-<store slug>` (Store.tsx OUTFIT_ART).
FAMILIES = {"EVIDENCE": "evidence-protection", "FORMAL": "cooperative-formal"}
for hero, (folder, code) in HEROES.items():
    for fam, slug in FAMILIES.items():
        SHELL.append(
            (f"heroes/{folder}/HERO-{code}-OUTFIT-S7-{fam}.png", f"outfit-{hero}-{slug}", 384, 88)
        )

VFX = [("prop.s7-vfx", "vfx/VFX-S7-SHEET.png"), ("prop.s7-robot-vfx", "vfx/VFX-S7-ROBOT.png")]


def defringe_file(path: Path, quality: int) -> int:
    a = np.asarray(Image.open(path).convert("RGBA"))
    out, n = defringe_env.clean(a)
    Image.fromarray(out, "RGBA").save(path, "WEBP", quality=quality, alpha_quality=90, method=6)
    return n


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    base = Path(args[0]).resolve()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    prov = import_stage2.provenance
    missing: list[str] = []
    for key, rel in VFX:
        if not (base / rel).exists():
            missing.append(rel)
            continue
        name = key.replace(".", "-")
        entry = import_stage2.grid_sheet(base / rel, name, 3, 2, False)
        n = defringe_file(PUBLIC / "art" / f"{name}.webp", defringe_env.SHEET_Q)
        assets[key] = prov(entry, rel, tool="Google Flow", edits=f"75 %; {NOTE}")
        print(f"{key}: {n} rim px recoloured")
    out = PUBLIC / "art/shell"
    for rel, name, width, quality in SHELL:
        src = base / rel
        if not src.exists():
            missing.append(rel)
            continue
        im = Image.open(src)
        cut = im.mode in ("RGBA", "LA", "P")
        im = im.convert("RGBA" if cut else "RGB")
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        dst = out / f"{name}.webp"
        im.save(dst, "WEBP", quality=quality, method=6)
        n = defringe_file(dst, quality) if cut else 0
        print(f"art/shell/{name}.webp {dst.stat().st_size // 1024} KB, {n} rim px recoloured")
    assets["story.stage7.keyart"] = prov(
        {"url": "art/shell/keyart-s7.webp"}, "ui/KEYART-S7-TITLE.png", tool="Google Flow"
    )
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(
        ["npx", "prettier", "--write", str(MANIFEST)],
        cwd=ROOT,
        check=False,
        shell=sys.platform == "win32",
    )
    if missing:
        print("missing:", ", ".join(missing))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
