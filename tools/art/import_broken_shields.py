"""Guo 2026-12-24: imports the enemies' sheets without their broken shield (BS01-BS08,
`codex_prompts_broken_shields.md`): the Wagon Guard and the Toll Enforcer, each at the scale of its sheet with the shield.
Flow pictures on #FF00FF are keyed first with `flow_magenta_to_sheet.py` into the Pictures repo.

    python3 tools/art/import_broken_shields.py ../pictures/FightForPeace
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import import_art  # noqa: E402  (3 x 2 sheet conversion)
import import_stage2  # noqa: E402  (provenance)

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
# kit -> (folder, file prefix)
KITS = {"guard": ("enemies/guard", "ENM-GUARD"), "tollenforcer": ("enemies/tollenforcer", "ENM-TOLLENF")}
# file suffix -> (game sheet key, the sheet with the shield whose scale it takes)
SHEETS = {
    "NOSHIELD-IDLE": ("noshield", "idle"),
    "NOSHIELD-WALK": ("noshield-walk", "walk"),
    "NOSHIELD-ATTACK": ("noshield-attack", "attack"),
    "NOSHIELD-FLEE": ("noshield-flee", "flee"),
}


def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    base = Path(sys.argv[1]).resolve()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    for kit, (folder, prefix) in KITS.items():
        for suffix, (key, twin) in SHEETS.items():
            scale = assets[f"enemy.{kit}.sheet.{twin}"]["sheet"]["scale"]
            p = import_art.source(base, folder, f"{prefix}-{suffix}")
            if p is None:
                print(f"missing {prefix}-{suffix}")
                continue
            e = import_art.convert(p, f"{kit}-{key}")
            e["sheet"]["scale"] = scale
            assets[f"enemy.{kit}.sheet.{key}"] = import_stage2.provenance(
                e, f"{folder}/{p.name}", tool="Google Flow", edits="magenta keyed, 3 x 2 reseated"
            )
            print(f"enemy.{kit}.sheet.{key}: {p.name}")
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
