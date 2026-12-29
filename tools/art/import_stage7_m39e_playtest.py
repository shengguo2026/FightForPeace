#!/usr/bin/env python3
"""M39e playtest (Guo 2026-12-28): imports Kong Rui's walk and Tian Hao's states, the two
sheets Codex made from the prompts in the thread (the Forum guards walked with a woman guard's
walk; Tian Hao waited and stood safe as the contract staffer).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage7_m39e_playtest.py ../pictures/FightForPeace

Both are people sheets fitted like the other B5 people (import_stage7_m39b.py): one adult
(Mountain's idle, 296 px), Kong's walk by its median cell, Tian Hao's states by cell 2 (standing
up, relieved). Codex drew them with hard (0 or 255) alpha, so the light outer ring is dropped as
for the other people sheets and the 75 % downscale smooths the outline. Other manifest entries
are kept. Requires Pillow and numpy.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import size_fixes  # noqa: E402
import import_art  # noqa: E402
import import_stage2  # noqa: E402
from import_medicineroad import MOUNTAIN_IDLE  # noqa: E402
from import_roadbetween_heroes import defringe  # noqa: E402
from import_stage7_m39b import upright_height  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"

PEOPLE = [
    ("npc.s7-kong.walk", "NPC-S7-KONG-WALK.png", "walk", 1.0),
    ("npc.s7-tianhao.states", "NPC-S7-TIANHAO-STATES.png", 2, 1.0),
]


def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    base = Path(sys.argv[1]).resolve()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    for key, file, cell, adults in PEOPLE:
        rel = f"npcs/{file}"
        src = defringe(base / rel)
        e = import_art.convert(src, key.replace(".", "-"))
        target = adults * MOUNTAIN_IDLE
        e["sheet"]["scale"] = round(target / max(1, upright_height(e, cell)), 3)
        print(f"{key}: {cell} -> {round(target)} px (scale {e['sheet']['scale']})")
        edits = "light outer ring dropped by Claude" if src != base / rel else None
        assets[key] = import_stage2.provenance(e, rel, tool="Codex", edits=edits)
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False)


if __name__ == "__main__":
    main()
