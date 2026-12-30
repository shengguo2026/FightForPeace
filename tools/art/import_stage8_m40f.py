#!/usr/bin/env python3
"""M40f: imports the Stage 8 effects, interface art, key art, Museum pictures, outfit previews and
the staging area's backdrop (Batches B8 to B11; Stage 8 spec §27.5, M40f plan Scope).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage8_m40f.py ../pictures/FightForPeace

What it does (APPROVED_VARIANTS.md "Use" files only; the `_flow` originals are not used):
  * B9: the staging area's four layers (`bg.stage8.staging.<layer>`), the last Stage 8 place.
  * B8: the two effect sheets (`VFX-S8-SHEET`, `VFX-S8-ROBOT`, 3x2 cells of 512) ->
    `prop.s8-vfx` and `prop.s8-robot-vfx`.
  * B10: the stage-select key art (`KEYART-S8-TITLE`) and the Campaign Completed picture
    (`KEYART-S8-FINALE`) -> art/shell/keyart-s8.webp, keyart-s8-finale.webp.
  * B11: the six HUD icon sheets, the two achievement sheets, the Open Hands and Shield emblem,
    the three Museum pictures and the sixteen Wardrobe previews (the Regional Peacekeeping
    Coordination Outfit and the Peace and Reconciliation Festival Attire of the four village
    heroes, Kael, Soren, Chen Yue and Lin Lan) -> art/shell/*.webp.

Every cut-out picture (everything but the key art and the layers' far and floor) gets the defringe
pass of `tools/art/defringe_env.py` before it is written (lesson AW5), and its provenance says so.
Other manifest entries are kept. Requires Pillow and numpy.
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
import import_art  # noqa: E402
import import_stage2  # noqa: E402  (provenance, grid sheets)
import size_fixes  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "apps/game/public"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
NOTE = defringe_env.NOTE

# Shell pictures: (source, output name, width, quality).
SHELL = [
    ("ui/KEYART-S8-TITLE.png", "keyart-s8", 1536, 82),
    ("ui/KEYART-S8-FINALE.png", "keyart-s8-finale", 1536, 82),
    ("ui/UI-BADGE-OPEN-HANDS.png", "badge-open-hands", 256, 90),
    ("ui/UI-S8-ACH-A.png", "icons-ach-s8-a", 768, 88),
    ("ui/UI-S8-ACH-B.png", "icons-ach-s8-b", 768, 88),
    ("ui/UI-S8-ICONS-COHORT.png", "icons-s8-cohort", 768, 88),
    ("ui/UI-S8-ICONS-ARCHIVE.png", "icons-s8-archive", 768, 88),
    ("ui/UI-S8-ICONS-CUSTODY.png", "icons-s8-custody", 768, 88),
    ("ui/UI-S8-ICONS-HUB.png", "icons-s8-hub", 768, 88),
    ("ui/UI-S8-ICONS-ROBOT.png", "icons-s8-robot", 768, 88),
    ("ui/UI-S8-ICONS-RHEA.png", "icons-s8-rhea", 768, 88),
    ("ui/UI-S8-MUSEUM-ARCHIVE.png", "artifact-stage8-accountability-archive", 512, 88),
    ("ui/UI-S8-MUSEUM-COLLECTION.png", "artifact-stage8-peacekeeping-collection", 512, 88),
    ("ui/UI-S8-MUSEUM-FINAL.png", "artifact-stage8-final-exhibit", 512, 88),
]
KEYART = {"keyart-s8", "keyart-s8-finale"}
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
FAMILIES = {"COORD": "peacekeeping-coordination", "FESTIVAL": "reconciliation-festival"}
for hero, (folder, code) in HEROES.items():
    for fam, slug in FAMILIES.items():
        SHELL.append(
            (f"heroes/{folder}/HERO-{code}-OUTFIT-S8-{fam}.png", f"outfit-{hero}-{slug}", 384, 88)
        )

VFX = [("prop.s8-vfx", "vfx/VFX-S8-SHEET.png"), ("prop.s8-robot-vfx", "vfx/VFX-S8-ROBOT.png")]
LAYERS = ["FAR", "MID", "FLOOR", "FG"]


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
    folder = "environments/stage8"
    for layer in LAYERS:
        p = base / folder / f"ENV-S8-STAGING-{layer}.png"
        if not p.exists():
            missing.append(p.name)
            continue
        entry = import_art.convert_layer(p, f"bg-s8-staging-{layer.lower()}", False)
        edits = None
        if layer in ("MID", "FG"):
            n = defringe_file(PUBLIC / entry["url"], import_art.BG_QUALITY)
            edits = NOTE
            print(f"bg-s8-staging-{layer.lower()}: {n} rim px recoloured")
        assets[f"bg.stage8.staging.{layer.lower()}"] = prov(
            entry, f"{folder}/{p.name}", tool="Google Flow", edits=edits
        )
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
        cut = im.mode in ("RGBA", "LA", "P") and name not in KEYART
        im = im.convert("RGBA" if cut else "RGB")
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        dst = out / f"{name}.webp"
        im.save(dst, "WEBP", quality=quality, method=6)
        n = defringe_file(dst, quality) if cut else 0
        print(f"art/shell/{name}.webp {dst.stat().st_size // 1024} KB, {n} rim px recoloured")
    assets["story.stage8.keyart"] = prov(
        {"url": "art/shell/keyart-s8.webp"}, "ui/KEYART-S8-TITLE.png", tool="Google Flow"
    )
    assets["story.stage8.finale"] = prov(
        {"url": "art/shell/keyart-s8-finale.webp"}, "ui/KEYART-S8-FINALE.png", tool="Google Flow"
    )
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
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
