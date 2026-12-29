#!/usr/bin/env python3
"""M40c: imports the backdrop layers of the four M40c places (Batch B9 of codex_prompts_stage8.md):
the logistics archive (`records`, Preserve the Physical Record), the Data-Control Spine (`spine`,
Hold the Data Spine), the contingency vault (`vault`, Accounts for Every Victim) and Damon's
executive suite (`suite`, Damon's Last Transaction). The people and props of Batches B4 and B7
(Damon's suite, custody and escort sheets, PROP-S8-ARCHIVE, -DATA, -COMMAND, -BREAK-A) came with
M40b at the M40a scale and are used as they are.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage8_m40c.py ../pictures/FightForPeace

The approved "Use" files of APPROVED_VARIANTS.md (#193 to #208) are read; the `_flow` originals
are not. Every middle and foreground layer goes through the defringe pass (lesson AW5) and is
listed in stage8_targets.txt; Stage 8 draws no foreground layer (lesson AZ7), but the layer is kept
in the manifest like the M40b places'. Other manifest entries are kept. Requires Pillow and numpy.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import import_art  # noqa: E402
import import_stage2  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
TARGETS = ROOT / "tools/art/stage8_targets.txt"
PLACES = {"records": "RECORDS", "spine": "SPINE", "vault": "VAULT", "suite": "SUITE"}
LAYERS = ["FAR", "MID", "FLOOR", "FG"]
NOTE = "defringe pass (tools/art/defringe_env.py)"
prov = import_stage2.provenance


def import_backdrops(base: Path, assets: dict) -> list[str]:
    missing: list[str] = []
    folder = "environments/stage8"
    for place, stem in PLACES.items():
        for layer in LAYERS:
            p = base / folder / f"ENV-S8-{stem}-{layer}.png"
            if not p.exists():
                missing.append(p.name)
                continue
            entry = import_art.convert_layer(p, f"bg-s8-{place}-{layer.lower()}", False)
            assets[f"bg.stage8.{place}.{layer.lower()}"] = prov(entry, f"{folder}/{p.name}", tool="Google Flow")
        print(f"bg.stage8.{place}")
    return missing


def defringe(keys: list[str]) -> None:
    names = [f"bg-s8-{p}-{l}" for p in PLACES for l in ("mid", "fg")]
    have = [n for n in TARGETS.read_text(encoding="utf-8").split() if n] if TARGETS.exists() else []
    TARGETS.write_text("\n".join(sorted(set(have) | set(names))) + "\n", encoding="utf-8")
    tool = str(ROOT / "tools/art/defringe_env.py")
    subprocess.run([sys.executable, tool, *[f"{n}.webp" for n in names]], cwd=ROOT, check=True)
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    for key in keys:
        p = manifest["assets"].get(key, {}).get("provenance")
        if p is not None and "defringe" not in p.get("edits", ""):
            p["edits"] = f"{p['edits']}; {NOTE}" if p.get("edits") else NOTE
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    base = Path(args[0]).resolve()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    missing = import_backdrops(base, assets)
    manifest["assets"] = dict(sorted(assets.items()))
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    defringe([f"bg.stage8.{p}.{l}" for p in PLACES for l in ("mid", "fg")])
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    if missing:
        print("missing:", ", ".join(missing))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
