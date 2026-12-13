#!/usr/bin/env python3
"""M33c: imports Lin Lan's sheets for every other weapon and mount (lessons U1 and Z1).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_reedwater_lin.py ../pictures/FightForPeace

What it does (codex_prompts_no_escape_at_reedwater.md Batch B11, #236-#283, and
codex_prompts_stage5_historical_weapons.md Batch H3 for the Fire Bucket; the approved "Use"
files of APPROVED_VARIANTS.md):
  * every weapon sheet with its armed walk under the shared sheet names
    (`hero.lin-lan.sheet.<key>`), so the shared WEAPON_POSES and WEAPON_STANCE tables draw
    her: B11 copies the cell order of Liang Zhen's historical sheets (checked prompt by
    prompt, lesson AA2), and her Stage 5 sheets (GATESTAFF, WORKAXE, SABER, WAGONHOOK) the
    order of the Stage 5 weapon sheets (0 pick-up, 1 ready, 2 strike, 3 airborne, 4 low,
    5 throw);
  * the Hook-Opportunity rescue and rope-restraint rescue sheets;
  * the seven horse and six motorbike sheets (2 x 2 grids, 75 %, no scale, like every
    other hero's mounted grids).
Fitted with Lin's idle scale (import_reedwater.py: idle cell 0 to 0.97 x Mountain), then
the Phase A scale fixes in size_fixes.py. Other manifest entries are kept. Requires Pillow.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import size_fixes  # noqa: E402
import import_art  # noqa: E402  (3 x 2 sheet conversion)
import import_stage2  # noqa: E402  (2 x 2 mounted grids, provenance)
import import_reedwater  # noqa: E402  (Lin's folder, prefix and target height)

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"

# key under hero.lin-lan.sheet. -> file suffix after HERO-LIN-.
KIT = {
    "staff-a": "STAFF-A",
    "staff-b": "STAFF-B",
    "staff-walk": "STAFF-WALK",
    "hike": "HIKESTAFF",
    "hike-walk": "HIKESTAFF-WALK",
    "handwheel": "HANDWHEEL",
    "handwheel-walk": "HANDWHEEL-WALK",
    "lance-a": "LANCE",
    "lance-walk": "LANCE-WALK",
    "revolver": "REVOLVER",
    "revolver-walk": "REVOLVER-WALK",
    "heavy": "HEAVY",
    "heavy-walk": "HEAVY-WALK",
    "axe": "AXE",
    "axe-walk": "AXE-WALK",
    "hammer": "HAMMER",
    "hammer-walk": "HAMMER-WALK",
    "hookpole": "HOOKPOLE",
    "hookpole-walk": "HOOKPOLE-WALK",
    "cudgel": "CUDGEL",
    "cudgel-walk": "CUDGEL-WALK",
    "utilhook": "UTILHOOK",
    "utilhook-walk": "UTILHOOK-WALK",
    "tireiron": "TIREIRON",
    "tireiron-walk": "TIREIRON-WALK",
    "saber": "SABER",
    "saber-walk": "SABER-WALK",
    "vstaff": "GATESTAFF",
    "vstaff-walk": "GATESTAFF-WALK",
    "waxe": "WORKAXE",
    "waxe-walk": "WORKAXE-WALK",
    "whook": "WAGONHOOK",
    "whook-walk": "WAGONHOOK-WALK",
    "hook-rescue": "HOOK-RESCUE",
    "rescue": "RESCUE",
    "bucket": "BUCKET",
    "bucket-walk": "BUCKET-WALK",
}
HORSE = ["RIDE", "GALLOP", "ATTACK", "DEFENSE", "SPECIAL", "ULTIMATE", "STABILITY"]
MOTORBIKE = ["RIDE", "ATTACK", "DEFENSE", "SPECIAL", "ULTIMATE", "STABILITY"]


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    base = Path(args[0]).resolve()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    prov = import_stage2.provenance
    hero, folder, prefix, target = import_reedwater.LIN
    idle = import_art.source(base, folder, f"{prefix}-IDLE")
    if idle is None:
        raise SystemExit(f"missing {prefix}-IDLE")
    scale = import_reedwater.fit(import_art.convert(idle, f"{hero}-idle"), 0, target)
    print(f"{hero}: scale {scale} (target {target} px)")
    missing: list[str] = []
    for key, suffix in KIT.items():
        p = import_art.source(base, folder, f"{prefix}-{suffix}")
        if p is None:
            missing.append(f"{prefix}-{suffix}")
            continue
        e = import_art.convert(p, f"{hero}-{key}")
        e["sheet"]["scale"] = scale
        assets[f"hero.{hero}.sheet.{key}"] = prov(e, f"{folder}/{p.name}")
    for family, grids in (("horse", HORSE), ("mount", MOTORBIKE)):
        for m in grids:
            rel = f"{folder}/{prefix}-{family.upper()}-{m}.png"
            if not (base / rel).exists():
                missing.append(rel)
                continue
            key = f"{family}-{m.lower()}"
            assets[f"hero.{hero}.sheet.{key}"] = prov(
                import_stage2.grid_sheet(base / rel, f"{hero}-{key}", 2, 2, False), rel, edits="75 %"
            )
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    if missing:
        print("missing:", ", ".join(missing))


if __name__ == "__main__":
    main()
