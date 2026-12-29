#!/usr/bin/env python3
"""M40a: imports the ten approved Stage 8 Part A anchor sheets for the Phase A scale check
(lessons W2, AD1, AX1 and AX5; M40a plan, "Phase A scale check on the anchors"). M40a puts none of
them into play; M40b to M40e import the rest of each character's sheets with the scale fixed here.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage8.py ../pictures/FightForPeace [--lineup=docs/art/m40a-lineup.png]

What it does (codex_prompts_stage8.md Part A, the approved "Use" files #012 to #021; all made in
Google Flow and refit to 3 x 2 grids of 512 px cells, 400 px standing figures with the feet on
y=471):
  * Rhea Calder's idle (`enemy.rhea.sheet.idle`) at 1.0 x Mountain's idle (296 px: about 48, of
    medium height), from cell 0.
  * The seven Compact Force role idles (`enemy.formguard|batonint|shieldctl|sysjammer|vectorlt|
    cmdanchor|cmdstriker.sheet.idle`) at 1.0, each from cell 0.
  * Leader Damon's suite (`npc.s8-damon.sheet.suite`) and Commander Han's poses
    (`npc.s8-han.sheet.poses`) at 0.97 (older, of ordinary height), from cell 0; Han's cell 4 is
    seated (about 0.62 standing).
  * Every new sheet goes through the defringe pass (lesson AW5) and is listed in
    tools/art/stage8_targets.txt.

The importer prints each fit and the head width of every pose (rows 10 to 26 below the crown,
lesson AX5): a pose whose head is more than 6 % off cell 0 is flagged.

--lineup writes the line-up picture at draw scale: Mountain with the ten idles (Han seated too),
then every pose of every sheet, row by row, beside Mountain.

Other manifest entries are kept. Record fixes in size_fixes.py (applied last). Requires Pillow and
numpy.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import size_fixes  # noqa: E402
import import_art  # noqa: E402  (3 x 2 sheet conversion)
import import_stage2  # noqa: E402  (provenance)
from import_medicineroad import MOUNTAIN_IDLE, drawn, fit, height  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
TARGETS = ROOT / "tools/art/stage8_targets.txt"

IDLE = "hero.mountain.s3.sheet.idle"
OLDER = round(0.97 * MOUNTAIN_IDLE)
HAN_SEATED = 4

# (manifest key, source, output name, fit cell, target px drawn).
STANDING = [
    ("enemy.rhea.sheet.idle", "enemies/rhea/ENM-RHEA-IDLE.png", "rhea-idle", 0, MOUNTAIN_IDLE),
    ("enemy.formguard.sheet.idle", "enemies/formguard/ENM-FORMGUARD-IDLE.png", "formguard-idle", 0, MOUNTAIN_IDLE),
    ("enemy.batonint.sheet.idle", "enemies/batonint/ENM-BATONINT-IDLE.png", "batonint-idle", 0, MOUNTAIN_IDLE),
    ("enemy.shieldctl.sheet.idle", "enemies/shieldctl/ENM-SHIELDCTL-IDLE.png", "shieldctl-idle", 0, MOUNTAIN_IDLE),
    ("enemy.sysjammer.sheet.idle", "enemies/sysjammer/ENM-SYSJAM-IDLE.png", "sysjammer-idle", 0, MOUNTAIN_IDLE),
    ("enemy.vectorlt.sheet.idle", "enemies/vectorlt/ENM-VECTORLT-IDLE.png", "vectorlt-idle", 0, MOUNTAIN_IDLE),
    ("enemy.cmdanchor.sheet.idle", "enemies/cmdanchor/ENM-CMDANCHOR-IDLE.png", "cmdanchor-idle", 0, MOUNTAIN_IDLE),
    ("enemy.cmdstriker.sheet.idle", "enemies/cmdstriker/ENM-CMDSTRIKER-IDLE.png", "cmdstriker-idle", 0, MOUNTAIN_IDLE),
    ("npc.s8-damon.sheet.suite", "npcs/NPC-S8-DAMON-SUITE.png", "s8-damon-suite", 0, OLDER),
    ("npc.s8-han.sheet.poses", "npcs/NPC-S8-HAN-POSES.png", "s8-han-poses", 0, OLDER),
]

NOTE = "defringe pass (tools/art/defringe_env.py)"


def head_width(fig: Image.Image) -> int:
    """The widest opaque run in rows 10 to 26 below the crown (lesson AX5)."""
    a = np.asarray(fig.getchannel("A")) >= 128
    rows = np.where(a.any(axis=1))[0]
    if len(rows) == 0:
        return 0
    top = int(rows[0])
    band = a[top + 10 : top + 27]
    widths = [int(np.ptp(np.where(r)[0])) + 1 for r in band if r.any()]
    return max(widths) if widths else 0


def import_anchors(base: Path, assets: dict) -> tuple[list[str], list[str]]:
    prov = import_stage2.provenance
    missing: list[str] = []
    names: list[str] = []
    for key, rel, name, cell, target in STANDING:
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_art.convert(base / rel, name)
        e["sheet"]["scale"] = fit(e, cell, target)
        print(f"{key}: cell {cell} {height(e, cell)} px, scale {e['sheet']['scale']} (target {target} px)")
        assets[key] = prov(e, rel, tool="Google Flow")
        names.append(name)
    return missing, names


def heads(assets: dict) -> None:
    for key, *_ in STANDING:
        if key not in assets:
            continue
        cells = assets[key]["sheet"]["cells"]
        ws = [head_width(drawn(assets, key, i)) if c else 0 for i, c in enumerate(cells)]
        base = ws[0] or 1
        flags = [f"{i}:{w}{' !' if w and abs(w / base - 1) > 0.06 else ''}" for i, w in enumerate(ws)]
        print(f"  head {key}: {' '.join(flags)}")


def defringe(names: list[str]) -> None:
    have = [n for n in TARGETS.read_text(encoding="utf-8").split() if n] if TARGETS.exists() else []
    TARGETS.write_text("\n".join(sorted(set(have) | set(names))) + "\n", encoding="utf-8")
    subprocess.run([sys.executable, str(ROOT / "tools/art/defringe_env.py"), *(f"{n}.webp" for n in names)], cwd=ROOT, check=True)
    # A sheet with no rim to recolour still records that it went through the pass.
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    for key, _, name, _, _ in STANDING:
        p = manifest["assets"].get(key, {}).get("provenance")
        if name in names and p is not None and "defringe" not in p.get("edits", ""):
            p["edits"] = f"{p['edits']}; {NOTE}: no light rim found" if p.get("edits") else f"{NOTE}: no light rim found"
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")


def lineup(assets: dict, out: Path) -> None:
    mtn = ("mountain", drawn(assets, IDLE))
    rows: list[list[tuple[str, Image.Image]]] = [[mtn]]
    for key, *_ in STANDING:
        if key in assets:
            rows[0].append((key.split(".")[1], drawn(assets, key)))
    if STANDING[-1][0] in assets:
        rows[0].append(("han seated", drawn(assets, STANDING[-1][0], HAN_SEATED)))
    for i in range(0, len(STANDING), 2):
        row = [mtn]
        for key, *_ in STANDING[i : i + 2]:
            if key not in assets:
                continue
            for c, cell in enumerate(assets[key]["sheet"]["cells"]):
                if cell:
                    row.append((f"{key.split('.')[1]} {c}", drawn(assets, key, c)))
        rows.append(row)
    pad = 20
    heights = [max(f.height for _, f in r) + 44 for r in rows]
    w = max(sum(f.width for _, f in r) + pad * (len(r) + 1) for r in rows)
    img = Image.new("RGB", (w, sum(heights) + 20), (236, 232, 222))
    d = ImageDraw.Draw(img)
    y = 10
    for r, h in zip(rows, heights):
        floor_y = y + h - 30
        d.line([(0, floor_y), (w, floor_y)], fill=(90, 90, 90), width=2)
        d.line([(0, floor_y - MOUNTAIN_IDLE), (w, floor_y - MOUNTAIN_IDLE)], fill=(200, 80, 60), width=1)
        d.line([(0, floor_y - OLDER), (w, floor_y - OLDER)], fill=(60, 120, 200), width=1)
        x = pad
        for n, f in r:
            img.paste(f, (x, floor_y - f.height), f)
            d.text((x, floor_y + 6), f"{n} {f.width}x{f.height}", fill=(30, 30, 30))
            x += f.width + pad
        y += h
    d.text((6, 2), "red: 296 px (Mountain idle)   blue: 287 px (0.97, Damon and Han)", fill=(30, 30, 30))
    img.save(out)
    print(f"line-up: {out} ({img.width}x{img.height})")


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    out = next((a.split("=", 1)[1] for a in sys.argv[1:] if a.startswith("--lineup=")), None)
    base = Path(args[0]).resolve()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    missing, names = import_anchors(base, assets)
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    defringe(names)
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    final = json.loads(MANIFEST.read_text(encoding="utf-8"))["assets"]
    heads(final)
    if out:
        lineup(final, Path(out))
    if missing:
        print("missing:", ", ".join(missing))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
