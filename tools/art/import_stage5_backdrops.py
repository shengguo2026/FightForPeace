#!/usr/bin/env python3
"""M32b: imports the seven approved Stage 5 area backdrops (environments/stage5).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage5_backdrops.py ../pictures/FightForPeace

Each area's far, mid, floor and fg layers (`ENV-<AREA>-FAR/MID/FLOOR/FG.png`, every one
approved on Pictures `main`, APPROVED_VARIANTS.md, Stage 5) become
`bg.stage5.<area>.<layer>` in the manifest. The game maps every Stage 5 arena, the relay
ride and the M32 Lab rooms of the same places to an area (`STAGE5_ROOM_AREA` in
packages/platform/src/media/stage5.ts). Stills, F01, music and the Museum are M32c.

Other manifest entries are kept. Requires Pillow.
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

# Area id (STAGE5_ROOM_AREA) -> environments/stage5 file prefix.
AREAS = {
    "ledgerannex": "LEDGERANNEX",
    "tradeentrance": "TRADEENTRANCE",
    "relayroad": "RELAYROAD",
    "reserve": "RESERVE",
    "storehouse": "STOREHOUSE",
    "warninggate": "WARNINGGATE",
    "workshop": "WORKSHOP",
}
LAYERS = ["FAR", "MID", "FLOOR", "FG"]


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    base = Path(sys.argv[1]).resolve()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    prov = import_stage2.provenance
    missing: list[str] = []
    folder = "environments/stage5"
    for area, stem0 in AREAS.items():
        for layer in LAYERS:
            stem = f"ENV-{stem0}-{layer}"
            p = import_art.source(base, folder, stem)
            if p is None:
                missing.append(stem)
                continue
            entry = import_art.convert_layer(p, f"bg-s5-{area}-{layer.lower()}", False)
            assets[f"bg.stage5.{area}.{layer.lower()}"] = prov(entry, f"{folder}/{p.name}")
            print(f"bg.stage5.{area}.{layer.lower()}")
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
