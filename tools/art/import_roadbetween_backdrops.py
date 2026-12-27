#!/usr/bin/env python3
"""M38c (Guo 2026-12-27): imports the four layers of *The Road Between*'s six places so the M38
Lab rooms stand on their own backdrops (spec §2 "Six environments"; APPROVED_VARIANTS.md #215 to
#238). The Chronicle (M38d) uses the same layers.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_roadbetween_backdrops.py ../pictures/FightForPeace

`environments/roadbetween/ENV-RB-<PLACE>-<LAYER>.png` -> `bg.road-between.<area>.<layer>`
(art/bg-rb-<area>-<layer>.webp). The `_flow` originals are not used. Other manifest entries are
kept. Requires Pillow.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import size_fixes  # noqa: E402
import import_art  # noqa: E402  (layer conversion)
import import_stage2  # noqa: E402  (provenance)

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"

# Area id (RB_ROOM_AREA) -> environments/roadbetween file prefix.
AREAS = {
    "camp": "CAMP",
    "gorge": "GORGE",
    "bridge": "BRIDGE",
    "cache": "CACHE",
    "shelter": "SHELTER",
    "gate": "GATE",
}
LAYERS = ["FAR", "MID", "FLOOR", "FG"]


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    base = Path(args[0]).resolve()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    missing: list[str] = []
    folder = "environments/roadbetween"
    for area, stem0 in AREAS.items():
        for layer in LAYERS:
            p = base / folder / f"ENV-RB-{stem0}-{layer}.png"
            if not p.exists():
                missing.append(p.name)
                continue
            entry = import_art.convert_layer(p, f"bg-rb-{area}-{layer.lower()}", False)
            assets[f"bg.road-between.{area}.{layer.lower()}"] = import_stage2.provenance(
                entry, f"{folder}/{p.name}", tool="Google Flow"
            )
            print(f"bg.road-between.{area}.{layer.lower()}")
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False)
    if missing:
        print("missing:", ", ".join(missing))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
