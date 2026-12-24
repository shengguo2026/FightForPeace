#!/usr/bin/env python3
"""M37d: imports The Vanishing Survey's environments, interface art, Museum renders, outfit
previews and portraits (spec 1.1 §28, §34.6; M37d plan task 4).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_vanishingsurvey_m37d.py ../pictures/FightForPeace [--only=backdrops,shell]

What it does (APPROVED_VARIANTS.md "Use" files only; the `_flow` originals are not used):
  * backdrops: the four layers of the nine places (`environments/vanishingsurvey`,
    `ENV-VS-<PLACE>-<LAYER>.png`) -> `bg.vanishing-survey.<area>.<layer>`
    (art/bg-vs-<area>-<layer>.webp).
  * shell: the six HUD icon sheets, the two achievement sheets, the text-free Survey Triangle
    emblem, the four Museum renders, the Survey Line Patrol outfit previews of the four village
    heroes and Lin Lan, the cast portraits (NPC-VS-PORTRAITS, Wen) and Ivo's portrait and
    expressions -> art/shell/*.webp.

Other manifest entries are kept. Requires Pillow.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import size_fixes  # noqa: E402
import import_art  # noqa: E402  (layer conversion)
import import_stage2  # noqa: E402  (provenance)

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "apps/game/public"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"

# Area id (VS_ROOM_AREA) -> environments/vanishingsurvey file prefix.
AREAS = {
    "depot": "DEPOT",
    "yard": "YARD",
    "bench": "BENCH",
    "market": "MARKET",
    "switchback": "SWITCHBACK",
    "incline": "INCLINE",
    "margin": "MARGIN",
    "station": "STATION",
    "lift": "LIFT",
}
LAYERS = ["FAR", "MID", "FLOOR", "FG"]

# Shell pictures: (source, output name, width, quality).
SHELL = [
    ("ui/UI-BADGE-SURVEY-TRIANGLE.png", "badge-survey-triangle", 256, 90),
    ("ui/UI-VS-ACH-A.png", "icons-ach-vs-a", 768, 88),
    ("ui/UI-VS-ACH-B.png", "icons-ach-vs-b", 768, 88),
    ("ui/UI-VS-ICONS-ITEMS.png", "icons-vs-items", 768, 88),
    ("ui/UI-VS-ICONS-EVIDENCE.png", "icons-vs-evidence", 768, 88),
    ("ui/UI-VS-ICONS-CUSTODY.png", "icons-vs-custody", 768, 88),
    ("ui/UI-VS-ICONS-CONDITION.png", "icons-vs-condition", 768, 88),
    ("ui/UI-VS-ICONS-CIVIC.png", "icons-vs-civic", 768, 88),
    ("ui/UI-VS-ICONS-MACHINE.png", "icons-vs-machine", 768, 88),
    ("ui/UI-VS-MUSEUM-ATLAS.png", "artifact-vs-hazard-atlas", 512, 88),
    ("ui/UI-VS-MUSEUM-BENCH.png", "artifact-vs-calibration-bench", 512, 88),
    ("ui/UI-VS-MUSEUM-FOLIOS.png", "artifact-vs-margin-folios", 512, 88),
    ("ui/UI-VS-MUSEUM-RESTORATION.png", "artifact-vs-atlas-restoration", 512, 88),
    ("npcs/NPC-VS-PORTRAITS.png", "portraits-vs-cast", 768, 88),
    ("npcs/NPC-VS-WEN.png", "portrait-vs-wen", 384, 88),
    ("enemies/ivo/ENM-IVO-PORTRAIT.png", "portrait-ivo", 384, 88),
    ("enemies/ivo/ENM-IVO-EXPRESSIONS.png", "portraits-ivo-expressions", 768, 88),
]
# Hero id -> (pictures folder, file code).
HEROES = {
    "mountain": ("mountain", "MTN"),
    "river": ("river", "RIV"),
    "wind": ("wind", "WND"),
    "fire": ("fire", "FIR"),
    "lin-lan": ("linlan", "LIN"),
}
# Store art follows `outfit-<hero>-<store slug>` (Store.tsx OUTFIT_ART).
for hero, (folder, code) in HEROES.items():
    SHELL.append(
        (f"heroes/{folder}/HERO-{code}-OUTFIT-VS-PATROL.png", f"outfit-{hero}-survey-line-patrol", 384, 88)
    )


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    only = None
    for a in sys.argv[1:]:
        if a.startswith("--only="):
            only = set(a.split("=", 1)[1].split(","))
    want = lambda part: only is None or part in only  # noqa: E731
    base = Path(args[0]).resolve()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    prov = import_stage2.provenance
    missing: list[str] = []
    if want("backdrops"):
        folder = "environments/vanishingsurvey"
        for area, stem0 in AREAS.items():
            for layer in LAYERS:
                stem = f"ENV-VS-{stem0}-{layer}"
                p = base / folder / f"{stem}.png"
                if not p.exists():
                    missing.append(stem)
                    continue
                entry = import_art.convert_layer(p, f"bg-vs-{area}-{layer.lower()}", False)
                assets[f"bg.vanishing-survey.{area}.{layer.lower()}"] = prov(
                    entry, f"{folder}/{p.name}", tool="Google Flow"
                )
                print(f"bg.vanishing-survey.{area}.{layer.lower()}")
    if want("shell"):
        out = PUBLIC / "art/shell"
        for rel, name, width, quality in SHELL:
            src = base / rel
            if not src.exists():
                missing.append(rel)
                continue
            im = Image.open(src)
            im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
            im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
            im.save(out / f"{name}.webp", "WEBP", quality=quality, method=6)
            print(f"art/shell/{name}.webp {(out / f'{name}.webp').stat().st_size // 1024} KB")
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
