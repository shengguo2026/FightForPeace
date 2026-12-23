#!/usr/bin/env python3
"""M36e: imports the Stage 6 environments, interface art and outfit previews (Batches B10-B12).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage6_m36e.py ../pictures/FightForPeace [--only=backdrops,shell]

What it does (APPROVED_VARIANTS.md "Use" files only; the `_flow` originals are not used):
  * backdrops: the B10 layers of the nine places (#169-#204, `environments/stage6`,
    `ENV-S6-<PLACE>-<LAYER>.png`) -> `bg.stage6.<area>.<layer>` (art/bg-s6-<area>-<layer>.webp).
  * shell: the B11 HUD icon sheets, the two achievement sheets, the bridge-and-sun emblem, the
    four Museum renders and the stage-select key art (`KEYART-S6-TITLE`, which replaces the
    M36a menu picture), and the B12 outfit previews (the Stage 6 default, the Infrastructure
    Emergency-Response Outfit and the Village Renewal Festival Attire of the four village
    heroes) -> art/shell/*.webp.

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

# Area id (STAGE6_ROOM_AREA) -> environments/stage6 file prefix.
AREAS = {
    "district": "DISTRICT",
    "bridge": "BRIDGE",
    "serviceroad": "SERVICEROAD",
    "solar": "SOLAR",
    "concourse": "CONCOURSE",
    "robotbay": "ROBOTBAY",
    "apron": "APRON",
    "terminal": "TERMINAL",
    "perimeter": "PERIMETER",
}
LAYERS = ["FAR", "MID", "FLOOR", "FG"]

# Shell pictures: (source, output name, width, quality).
SHELL = [
    ("ui/KEYART-S6-TITLE.png", "keyart-s6", 1536, 82),
    ("ui/UI-BADGE-BRIDGE-SUN.png", "badge-bridge-sun", 256, 90),
    ("ui/UI-S6-ACH-A.png", "icons-ach-s6-a", 768, 88),
    ("ui/UI-S6-ACH-B.png", "icons-ach-s6-b", 768, 88),
    ("ui/UI-S6-ICONS-ASSETS.png", "icons-s6-assets", 768, 88),
    ("ui/UI-S6-ICONS-STATES.png", "icons-s6-states", 768, 88),
    ("ui/UI-S6-ICONS-PURSUIT.png", "icons-s6-pursuit", 768, 88),
    ("ui/UI-S6-ICONS-ROBOT.png", "icons-s6-robot", 768, 88),
    ("ui/UI-S6-ICONS-ARMS.png", "icons-s6-arms", 768, 88),
    ("ui/UI-S6-ICONS-CARGO.png", "icons-s6-cargo", 768, 88),
    ("ui/UI-S6-MUSEUM-INSTRUMENT.png", "artifact-stage6-abandoned-instrument", 512, 88),
    ("ui/UI-S6-MUSEUM-BALANCE.png", "artifact-stage6-power-in-balance", 512, 88),
    ("ui/UI-S6-MUSEUM-HELPER.png", "artifact-stage6-old-helper", 512, 88),
    ("ui/UI-S6-MUSEUM-RENEWAL.png", "artifact-stage6-renewal-cooperation", 512, 88),
]
HEROES = {"mountain": "MTN", "river": "RIV", "wind": "WND", "fire": "FIR"}
# Store art follows `outfit-<hero>-<store slug>` (Store.tsx OUTFIT_ART).
FAMILIES = {
    "DEFAULT": "s6-default",
    "EMERGENCY": "infrastructure-response",
    "FESTIVAL": "renewal-festival",
}
for hero, code in HEROES.items():
    for fam, slug in FAMILIES.items():
        SHELL.append(
            (f"heroes/{hero}/HERO-{code}-OUTFIT-S6-{fam}.png", f"outfit-{hero}-{slug}", 384, 88)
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
        folder = "environments/stage6"
        for area, stem0 in AREAS.items():
            for layer in LAYERS:
                stem = f"ENV-S6-{stem0}-{layer}"
                p = base / folder / f"{stem}.png"
                if not p.exists():
                    missing.append(stem)
                    continue
                entry = import_art.convert_layer(p, f"bg-s6-{area}-{layer.lower()}", False)
                assets[f"bg.stage6.{area}.{layer.lower()}"] = prov(
                    entry, f"{folder}/{p.name}", tool="Google Flow"
                )
                print(f"bg.stage6.{area}.{layer.lower()}")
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
        assets["story.stage6.keyart"] = prov(
            {"url": "art/shell/keyart-s6.webp"}, "ui/KEYART-S6-TITLE.png", tool="Google Flow"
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
