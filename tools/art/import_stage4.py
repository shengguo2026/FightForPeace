#!/usr/bin/env python3
"""M31a: imports the approved Stage 4 systems art (road crew, Soren, Chen Yue, Kael, tools, people, props).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage4.py ../pictures/FightForPeace [--only=enemies,heroes,npcs,props]

What it does (codex_prompts_stage4.md; every Stage 4 gameplay sheet is a 3 x 2 grid unless
named a mounted grid):
  * enemies: Kael Rell (idle, walk, pursuit A and B, chain A and B, defense, resolve, hit,
    capture), Soren Beck and Chen Yue (idle, walk, kicks or throws, evade or restrain, hit,
    withdraw) and the six road-crew roles (idle, walk, role sheets, hit) ->
    `enemy.<kit>.sheet.<suffix>`. The Bike Pursuer's RIDE, ATTACK and DISMOUNT are 2 x 2
    mounted grids (`mount-ride`, `mount-attack`, `mount-dismount`); on foot it has FOOT,
    WALK and HIT.
  * heroes: the Folding Road Baton (`baton`) and the Tire Iron (`tireiron`) in the Stage 3
    outfit, and their base-outfit twins (`hero.<id>.base.sheet.<key>`). Spec §24.1: tools
    are carried with the plain walk and the tool drawn in hand (no tool walk sheet).
  * npcs: the archivist and the three protected groups (pose and walk sheets) ->
    `npc.s4-<unit id>.sheet` / `.walk` (the objectives view draws them).
  * props: the Stage 4 weapons, food, evidence, roadside and facility objects (3 x 2) and
    the convoy van states (2 x 2) -> `prop.s4-<name>`.

Draw scales: no Stage 4 scale was recorded at approval, so each kit is fitted once, from
its idle cell 0, to the standing height of its role (the Stage 3 and Storm crews stand
about 300 px, the bosses 315-320 px) and that one scale is used for all its sheets, as the
prompts draw every sheet of a character at one size. Hero tool sheets are fitted from
their ready cell (1) to the hero's Stage 3 idle height. Check by eye; record fixes in
size_fixes.py (applied last). Other manifest entries are kept. Requires Pillow.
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

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"

# kit -> (folder, prefix, idle suffix, sheet suffixes, standing height in px).
ENEMIES: dict[str, tuple[str, str, str, list[str], int]] = {
    "kael": (
        "enemies/kael",
        "ENM-KAEL",
        "IDLE",
        ["IDLE", "WALK", "PURSUIT-A", "PURSUIT-B", "CHAIN-A", "CHAIN-B", "DEFENSE", "RESOLVE", "HIT", "CAPTURE", "RESOLVE-WALK"],
        315,
    ),
    "soren": ("enemies/soren", "ENM-SOREN", "IDLE", ["IDLE", "WALK", "KICKS", "EVADE", "HIT", "WITHDRAW"], 312),
    "chenyue": ("enemies/chenyue", "ENM-CHEN", "IDLE", ["IDLE", "WALK", "THROWS", "RESTRAIN", "HIT", "WITHDRAW"], 296),
    "blocker": ("enemies/blocker", "ENM-BLOCKER", "IDLE", ["IDLE", "WALK", "ATTACK", "BARRIER", "HIT"], 318),
    "interceptor": ("enemies/interceptor", "ENM-INTERCEPTOR", "IDLE", ["IDLE", "WALK", "ATTACK", "HIT"], 296),
    "restrainer": ("enemies/restrainer", "ENM-RESTRAINER", "IDLE", ["IDLE", "WALK", "STRAP", "HIT"], 304),
    "cbreaker": ("enemies/cbreaker", "ENM-CBREAKER", "IDLE", ["IDLE", "WALK", "ATTACK", "HIT"], 304),
    "grappler": ("enemies/grappler", "ENM-GRAPPLER", "IDLE", ["IDLE", "WALK", "COUNTER", "HIT"], 306),
    "pursuer": ("enemies/pursuer", "ENM-PURSUER", "FOOT", ["FOOT", "WALK", "HIT"], 300),
}
# The Bike Pursuer on its bike: 2 x 2 mounted grids (no scale, like the Mounted Raider).
PURSUER_MOUNT = ["RIDE", "ATTACK", "DISMOUNT"]

HEROES = {
    "mountain": ("heroes/mountain", "HERO-MTN"),
    "river": ("heroes/river", "HERO-RIV"),
    "wind": ("heroes/wind", "HERO-WND"),
    "fire": ("heroes/fire", "HERO-FIR"),
}
TOOLS = {"baton": "BATON", "tireiron": "TIREIRON"}
# The ready stance stands a little lower than the idle (knees bent).
READY_HEIGHT = 0.95

# unit id -> (pose sheet, walk sheet).
NPCS = {
    "archivist": ("NPC-S4-ARCHIVIST.png", "NPC-S4-ARCHIVIST-WALK.png"),
    "travelers": ("NPC-S4-TRAVELERS.png", "NPC-S4-TRAVELERS-WALK.png"),
    "waystation": ("NPC-S4-WAYSTATION.png", "NPC-S4-WAYSTATION-WALK.png"),
    "annex": ("NPC-S4-ANNEX.png", "NPC-S4-ANNEX-WALK.png"),
}
NPC_HEIGHT = 290
# Guo 2026-12-01 (M31a playtest): sheets drawn in another shade of the same outfit, matched
# to the colours of the kit's idle (Soren's WALK came out in a lighter, washed-out denim and
# his outfit changed between walking and fighting). Sheet -> reference sheet.
COLOUR_MATCH = {"soren-walk": "soren-idle"}


def colour_match(name: str, ref: str) -> None:
    """Moves the cloth (bluish) pixels of `name` to the mean and spread of `ref`'s."""
    import numpy as np
    from PIL import Image

    out = import_art.OUT_DIR / f"{name}.webp"
    a = np.array(Image.open(out).convert("RGBA")).astype(float)
    r = np.array(Image.open(import_art.OUT_DIR / f"{ref}.webp").convert("RGBA")).astype(float)

    def cloth(x):
        return (x[..., 3] > 0) & (x[..., 2] > x[..., 0] + 10)

    ma, mr = cloth(a), cloth(r)
    src, dst = a[..., :3][ma], r[..., :3][mr]
    rgb = a[..., :3]
    rgb[ma] = np.clip((src - src.mean(0)) / src.std(0) * dst.std(0) * 1.15 + dst.mean(0), 0, 255)
    a[..., :3] = rgb
    Image.fromarray(a.astype(np.uint8)).save(
        out, "WEBP", quality=import_art.WEBP_QUALITY, alpha_quality=90, method=6
    )
PROPS3 = ["WEAPONS", "FOOD", "EVIDENCE", "ROADSIDE", "WAYSTATION", "FACILITY", "MARKS"]
PROPS2 = ["CONVOY"]


def height(entry: dict, cell: int) -> int:
    c = entry["sheet"]["cells"][cell]
    return int(c["foot"]) - int(c["y0"])


def fit(entry: dict, cell: int, target: float) -> float:
    return round(target / max(1, height(entry, cell)), 3)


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
    if want("enemies"):
        for kit, (folder, prefix, idle, sheets, target) in ENEMIES.items():
            scale: float | None = None
            for suffix in [idle] + [s for s in sheets if s != idle]:
                p = import_art.source(base, folder, f"{prefix}-{suffix}")
                if p is None:
                    missing.append(f"{prefix}-{suffix}")
                    continue
                key = suffix.lower()
                entry = import_art.convert(p, f"{kit}-{key}")
                if f"{kit}-{key}" in COLOUR_MATCH:
                    colour_match(f"{kit}-{key}", COLOUR_MATCH[f"{kit}-{key}"])
                if scale is None:
                    scale = fit(entry, 0, target)
                    print(f"{kit}: scale {scale}")
                entry["sheet"]["scale"] = scale
                assets[f"enemy.{kit}.sheet.{key}"] = prov(entry, f"{folder}/{p.name}")
        for m in PURSUER_MOUNT:
            rel = f"enemies/pursuer/ENM-PURSUER-{m}.png"
            if not (base / rel).exists():
                missing.append(rel)
                continue
            key = f"mount-{m.lower()}"
            assets[f"enemy.pursuer.sheet.{key}"] = prov(
                import_stage2.grid_sheet(base / rel, f"pursuer-{key}", 2, 2, False), rel, edits="75 %"
            )
    if want("heroes"):
        for hero, (folder, prefix) in HEROES.items():
            idle = assets.get(f"hero.{hero}.s3.sheet.idle") or assets[f"hero.{hero}.sheet.idle"]
            stand = height(idle, 0) * idle["sheet"].get("scale", 1) * READY_HEIGHT
            for key, suffix in TOOLS.items():
                for twin, stem in (("sheet", f"{prefix}-{suffix}"), ("base.sheet", f"{prefix}-BASE-{suffix}")):
                    p = import_art.source(base, folder, stem)
                    if p is None:
                        missing.append(stem)
                        continue
                    name = f"{hero}-{key}" if twin == "sheet" else f"{hero}-base-{key}"
                    entry = import_art.convert(p, name)
                    entry["sheet"]["scale"] = fit(entry, 1, stand)
                    print(f"{hero} {twin}.{key}: scale {entry['sheet']['scale']}")
                    assets[f"hero.{hero}.{twin}.{key}"] = prov(entry, f"{folder}/{p.name}")
                # Guo 2026-12-01: optional tool walk cycles (HERO-*-BATON-WALK and the BASE
                # twin), fitted from contact cell 0 to the hero's walk; without one the plain
                # walk is drawn with the tool in the back hand.
                walk = assets.get(f"hero.{hero}.s3.sheet.walk") or assets[f"hero.{hero}.sheet.walk"]
                stride = height(walk, 0) * walk["sheet"].get("scale", 1)
                for twin, stem in (("sheet", f"{prefix}-{suffix}-WALK"), ("base.sheet", f"{prefix}-BASE-{suffix}-WALK")):
                    p = import_art.source(base, folder, stem)
                    if p is None:
                        continue
                    name = f"{hero}-{key}-walk" if twin == "sheet" else f"{hero}-base-{key}-walk"
                    entry = import_art.convert(p, name)
                    entry["sheet"]["scale"] = fit(entry, 0, stride)
                    assets[f"hero.{hero}.{twin}.{key}-walk"] = prov(entry, f"{folder}/{p.name}")
    if want("npcs"):
        for key, (pose, walk) in NPCS.items():
            entry = import_stage2.grid_sheet(base / "npcs" / pose, f"npc-s4-{key}", 3, 2, False)
            entry["sheet"]["scale"] = fit(entry, 0, NPC_HEIGHT)
            assets[f"npc.s4-{key}.sheet"] = prov(entry, f"npcs/{pose}", edits="75 %")
            w = import_stage2.grid_sheet(base / "npcs" / walk, f"npc-s4-{key}-walk", 3, 2, False, clear=16)
            w["sheet"]["scale"] = fit(w, 0, NPC_HEIGHT)
            assets[f"npc.s4-{key}.walk"] = prov(w, f"npcs/{walk}", edits="75 %")
    if want("props"):
        for prop, (cols, rows) in [*((p, (3, 2)) for p in PROPS3), *((p, (2, 2)) for p in PROPS2)]:
            rel = f"props/PROP-S4-{prop}.png"
            if not (base / rel).exists():
                missing.append(rel)
                continue
            key = f"prop.s4-{prop.lower()}"
            assets[key] = prov(
                import_stage2.grid_sheet(base / rel, key.replace(".", "-"), cols, rows, False), rel, edits="75 %"
            )
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    if missing:
        print("missing:", ", ".join(missing))


if __name__ == "__main__":
    main()
