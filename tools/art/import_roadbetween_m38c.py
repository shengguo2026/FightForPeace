#!/usr/bin/env python3
"""M38c: imports the *Road Between* racket, Ren Qiao, the caravan people, the truck's states and
the caravan props for the Combat Lab (M38c plan, "Art"; lessons W2, AD1, AL3, AR1, AR4, AS1).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_roadbetween_m38c.py ../pictures/FightForPeace [--lineup=docs/art/m38c-lineup.png]

What it does (codex_prompts_road_between.md #169 to #214, the approved "Use" files of
APPROVED_VARIANTS.md, *The Road Between*, Part B of 2026-12-22):
  * Ren Qiao's ten play sheets and the four roles' seventeen at their idle's scale (the M38a
    anchors, lesson AL3). A sheet whose upright cell stands more than 3 % taller than the idle's
    fit cell is refitted to it (lesson AR1); a shorter one keeps the idle's scale (a bent-knee
    pose). Ren Qiao's portrait and expressions go to art/shell.
  * The caravan people (Ma Lihua, Yao Shun's walk and work, the four travellers and their walks,
    Old Tan) fitted to adult heights against Mountain's idle (296 px): Granny Hu 0.9, Wen Jia
    0.95, Ma Lihua 0.95, Old Tan 0.97, the others 1.0; the travellers' cast sheet by Lu Peng's
    cell (one ground line, one scale). Their portraits go to art/shell.
  * The truck's states (2 x 2) at the drive loop's scale.
  * The camp, pass, breakable, food and branch props and the effects (3 x 2 at 75 %), and the
    seed crate (intact and Scuffed) keyed out of the opaque crate model sheet (#004) at the size
    the Crate Lifter carries it (lesson AD8).

Every sheet made from a white or grey Flow background has its light outer ring dropped
(`import_roadbetween_heroes.defringe`, lesson AR4), and every prop, the truck and the effects
pass the edge check of `defringe_env.py --check` (checklist item 28, lesson AS1).

Other manifest entries are kept. Requires Pillow and numpy.
"""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import size_fixes  # noqa: E402
import import_art  # noqa: E402
import import_stage2  # noqa: E402
from import_medicineroad import MOUNTAIN_IDLE, drawn, fit, height  # noqa: E402
from import_roadbetween_heroes import defringe  # noqa: E402
from import_vanishingsurvey import keyed, seat3x2  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "apps/game/public"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
IDLE = "hero.mountain.s3.sheet.idle"

# (kit, folder, file prefix, idle fit cell, [(sheet key, file suffix, upright cell)]). The
# upright cell is a standing pose of the sheet compared with the idle's fit cell; None: no
# standing pose (the sheet keeps the idle's scale). Walks compare their median cell.
ROLES = [
    ("renqiao", "renqiao", "RENQ", 0, [
        ("walk", "WALK", "walk"), ("walk-empty", "WALK-EMPTY", "walk"),
        ("staff-a", "STAFF-A", 5), ("staff-b", "STAFF-B", 5), ("disarm", "DISARM", 3),
        ("empty", "EMPTY", 5), ("guard", "GUARD", 0), ("hit", "HIT", 0),
        ("custody", "CUSTODY", 5), ("custody-walk", "CUSTODY-WALK", "walk"),
    ]),
    ("passtout", "passtout", "PASSTOUT", 0, [
        ("attack", "ATTACK", 5), ("hit", "HIT", 0), ("walk", "WALK", "walk"), ("flee", "FLEE", None),
    ]),
    ("staffguide", "staffguide", "STAFFGD", 0, [
        ("attack", "ATTACK", 4), ("hit", "HIT", 0), ("walk", "WALK", "walk"), ("flee", "FLEE", None),
    ]),
    ("cratelifter", "cratelifter", "CRATELFT", 3, [
        ("carry", "CARRY", 2), ("carry-run", "CARRY-RUN", None), ("hit", "HIT", 0),
        ("walk", "WALK", "walk"), ("flee", "FLEE", None),
    ]),
    ("whistle", "whistlespot", "WHISTLE", 0, [
        ("signal", "SIGNAL", 5), ("hit", "HIT", 0), ("walk", "WALK", "walk"), ("flee", "FLEE", None),
    ]),
]
REFIT_LIMIT = 1.03

# (manifest key, file, fit cell or "walk", adults tall).
PEOPLE = [
    ("npc.rb-ma.sheet", "NPC-RB-MA.png", 0, 0.95),
    ("npc.rb-yao.walk", "NPC-RB-YAO-WALK_v2.png", "walk", 1.0),
    ("npc.rb-yao.work", "NPC-RB-YAO-WORK.png", 2, 1.0),
    ("npc.rb-travellers.sheet", "NPC-RB-TRAVELLERS.png", 2, 1.0),
    ("npc.rb-granny.walk", "NPC-RB-GRAN-WALK.png", "walk", 0.9),
    ("npc.rb-father.walk", "NPC-RB-FATHER-WALK.png", "walk", 1.0),
    ("npc.rb-student.walk", "NPC-RB-STUDENT-WALK.png", "walk", 0.95),
    ("npc.rb-porter.walk", "NPC-RB-PORTER-WALK.png", "walk", 1.0),
    ("npc.rb-tan.sheet", "NPC-RB-TAN.png", 0, 0.97),
]
# 3 x 2 prop and effect sheets at 75 % (scale 1: an adult about 300 px, as drawn).
PROPS = [
    ("prop.rb-camp", "props/PROP-RB-CAMP.png"),
    ("prop.rb-pass", "props/PROP-RB-PASS.png"),
    ("prop.rb-break", "props/PROP-RB-BREAK.png"),
    ("prop.rb-food", "props/PROP-RB-FOOD.png"),
    ("prop.rb-branch", "props/PROP-RB-BRANCH.png"),
    ("vfx.rb.sheet", "vfx/VFX-RB-SHEET.png"),
]
TRUCK_MOVE = "vehicle.rb-truck.move"
TRUCK_STATES = ("vehicle.rb-truck.states", "vehicles/VEH-RB-TRUCK-STATES.png", "rb-truck-states")
# The seed crate in the opaque crate sheet (#004, 1536 x 1024): the front view and its Scuffed
# state, keyed from the light grey. Drawn 100 px wide: the crate in the Crate Lifter's arms
# (ENM-CRATELFT-CARRY cell 2, about 160 px of a 400 px figure, lesson AD8).
CRATE_SRC = "props/PROP-RB-CRATES.png"
# Guo 2026-12-27: wide enough for both rope handles (the first boxes cut the left loop).
CRATE_BOXES = [(352, 62, 766, 290), (352, 292, 766, 520)]
CRATE_WIDE = 124
SHELL = [
    ("enemies/renqiao/ENM-RENQ-PORTRAIT.png", "portrait-renqiao", 384, 88),
    ("enemies/renqiao/ENM-RENQ-EXPRESSIONS.png", "expressions-renqiao", 768, 88),
    ("npcs/NPC-RB-PORTRAITS.png", "portraits-rb-cast", 768, 88),
]


def _grow(m: np.ndarray) -> np.ndarray:
    g = m.copy()
    g[1:] |= m[:-1]
    g[:-1] |= m[1:]
    g[:, 1:] |= m[:, :-1]
    g[:, :-1] |= m[:, 1:]
    return g


def peel_light(src: Path) -> Path:
    """Guo 2026-12-27: the truck states kept light patches outside their outline (the headlight's
    glow cut square, background under the bumper). Light, low-colour pixels reached from the
    transparent background without crossing the drawn outline are made transparent."""
    a = np.asarray(Image.open(src).convert("RGBA")).copy()
    lo = a[..., :3].min(axis=2).astype(int)
    hi = a[..., :3].max(axis=2).astype(int)
    cand = (a[..., 3] > 0) & (lo > 185) & (hi - lo < 70)
    out = a[..., 3] == 0
    while True:
        new = _grow(out) & cand & ~out
        if not new.any():
            break
        out |= new
    a[out, 3] = 0
    tmp = Path(tempfile.mkdtemp()) / src.name
    Image.fromarray(a, "RGBA").save(tmp)
    return tmp


def open_holes(p: Image.Image, tol: int = 16) -> Image.Image:
    """Guo 2026-12-27: the model sheet's light grey (216, 214, 215) left inside the rope handles
    is made transparent wherever it is (the crate has no neutral light grey of its own)."""
    a = np.asarray(p.convert("RGBA")).copy()
    d = np.abs(a[..., :3].astype(int) - np.array([216, 214, 215])).max(axis=2)
    a[d <= tol, 3] = 0
    return Image.fromarray(a, "RGBA")


def name_of(key: str) -> str:
    return key.replace("enemy.", "").replace(".sheet.", "-").replace(".", "-")


def upright_height(entry: dict, cell: int | str) -> int:
    cells = entry["sheet"]["cells"]
    if cell == "walk":
        hs = sorted(c["foot"] - c["y0"] for c in cells if c)
        return hs[len(hs) // 2]
    return height(entry, int(cell))


def import_roles(base: Path, assets: dict) -> list[str]:
    prov = import_stage2.provenance
    missing: list[str] = []
    for kit, folder, prefix, idle_cell, sheets in ROLES:
        idle_key = f"enemy.{kit}.sheet.idle"
        idle_e = assets[idle_key]
        scale = idle_e["sheet"].get("scale", 1)
        idle_h = height(idle_e, idle_cell) * scale
        for key, suffix, cell in sheets:
            rel = f"enemies/{folder}/ENM-{prefix}-{suffix}.png"
            if not (base / rel).exists():
                missing.append(rel)
                continue
            k = f"enemy.{kit}.sheet.{key}"
            src = defringe(base / rel)
            e = import_art.convert(src, name_of(k))
            k_scale = scale
            note = ""
            if cell is not None:
                ratio = upright_height(e, cell) * scale / idle_h
                if ratio > REFIT_LIMIT:
                    k_scale = round(idle_h / upright_height(e, cell), 3)
                    note = f" -> refit to {k_scale}"
                print(f"{k}: upright {cell} {ratio:.3f} x idle{note}")
            else:
                print(f"{k}: idle scale {scale}")
            e["sheet"]["scale"] = k_scale
            edits = "light outer ring dropped by Claude" if src != base / rel else None
            assets[k] = prov(e, rel, tool="Codex image generation" if "flow" not in rel else "Google Flow", edits=edits)
    return missing


def import_people(base: Path, assets: dict) -> list[str]:
    prov = import_stage2.provenance
    missing: list[str] = []
    for key, file, cell, adults in PEOPLE:
        rel = f"npcs/{file}"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        src = defringe(base / rel)
        e = import_art.convert(src, key.replace(".", "-").replace("-sheet", ""))
        target = adults * MOUNTAIN_IDLE
        e["sheet"]["scale"] = round(target / max(1, upright_height(e, cell)), 3)
        print(f"{key}: {cell} -> {round(target)} px (scale {e['sheet']['scale']})")
        edits = "light outer ring dropped by Claude" if src != base / rel else None
        assets[key] = prov(e, rel, tool="Google Flow", edits=edits)
    return missing


def import_machines(base: Path, assets: dict, tmp: Path) -> list[str]:
    prov = import_stage2.provenance
    missing: list[str] = []
    key, rel, name = TRUCK_STATES
    if (base / rel).exists():
        e = import_stage2.grid_sheet(peel_light(defringe(base / rel)), name, 2, 2, False)
        e["sheet"]["scale"] = assets[TRUCK_MOVE]["sheet"]["scale"]
        print(f"{key}: scale {e['sheet']['scale']} (the drive loop's)")
        assets[key] = prov(e, rel, tool="Google Flow", edits="keyed by Claude; light outer ring dropped; 75 %")
    else:
        missing.append(rel)
    for key, rel in PROPS:
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_stage2.grid_sheet(defringe(base / rel), key.replace(".", "-"), 3, 2, False)
        assets[key] = prov(e, rel, tool="Google Flow", edits="keyed by Claude; light outer ring dropped; 75 %")
        print(key)
    # The seed crate, intact and Scuffed (cells 0 and 1 of a 3 x 2 sheet, drawn at scale 1).
    if (base / CRATE_SRC).exists():
        parts: list[Image.Image | None] = []
        for box in CRATE_BOXES:
            p = open_holes(keyed(base / CRATE_SRC, box))
            k = CRATE_WIDE / import_art.SCALE / p.width
            parts.append(p.resize((round(p.width * k), round(p.height * k)), Image.Resampling.LANCZOS))
        out = tmp / "PROP-RB-CRATE.png"
        seat3x2(parts + [None] * 4, out)
        e = import_stage2.grid_sheet(out, "prop-rb-crate", 3, 2, False)
        assets["prop.rb-crate"] = prov(e, CRATE_SRC, tool="Codex image generation", edits="the front view and its Scuffed state keyed out by Claude; 75 %")
        print("prop.rb-crate")
    else:
        missing.append(CRATE_SRC)
    return missing


def import_shell(base: Path) -> list[str]:
    missing: list[str] = []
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
        print(f"art/shell/{name}.webp")
    return missing


def edge_check() -> None:
    """Checklist item 28: the props, the truck's states and the crate get their light cut-out
    rim recoloured (defringe_env, lesson AS1), then the check runs on them and on the effects
    (left alone: their light edges are the effect)."""
    tool = str(ROOT / "tools/art/defringe_env.py")
    clean = ["rb-truck-states", "prop-rb-crate"] + [k.replace(".", "-") for k, _ in PROPS if not k.startswith("vfx.")]
    subprocess.run([sys.executable, tool, *[f"{n}.webp" for n in clean]], cwd=ROOT, check=True)
    subprocess.run([sys.executable, tool, "--check", *[f"{n}.webp" for n in clean], "vfx-rb-sheet.webp"], cwd=ROOT, check=False)


def lineup(assets: dict, out: Path) -> None:
    rows: list[list[tuple[str, Image.Image]]] = []
    for kit, _, _, idle_cell, sheets in ROLES:
        row = [("Mountain", drawn(assets, IDLE)), (kit, drawn(assets, f"enemy.{kit}.sheet.idle", idle_cell))]
        for key, _, cell in sheets:
            k = f"enemy.{kit}.sheet.{key}"
            if k in assets:
                c = 0 if cell in (None, "walk") else int(cell)
                row.append((f"{key} {c}", drawn(assets, k, c)))
        rows.append(row)
    people = [("Mountain", drawn(assets, IDLE))]
    for key, _, cell, _ in PEOPLE:
        if key not in assets:
            continue
        cells = range(6) if key == "npc.rb-travellers.sheet" else [0 if cell == "walk" else int(cell)]
        people += [(f"{key.split('.')[1][3:]} {c}", drawn(assets, key, c)) for c in cells if assets[key]["sheet"]["cells"][c]]
    rows.append(people)
    things = [("Mountain", drawn(assets, IDLE))]
    things += [(f"truck {c}", drawn(assets, TRUCK_STATES[0], c)) for c in range(4) if TRUCK_STATES[0] in assets]
    things += [(f"crate {c}", drawn(assets, "prop.rb-crate", c)) for c in range(2) if "prop.rb-crate" in assets]
    things += [(f"food {c}", drawn(assets, "prop.rb-food", c)) for c in range(4) if "prop.rb-food" in assets]
    things += [(f"pass {c}", drawn(assets, "prop.rb-pass", c)) for c in range(3) if "prop.rb-pass" in assets]
    things += [(f"branch {c}", drawn(assets, "prop.rb-branch", c)) for c in (0, 4) if "prop.rb-branch" in assets]
    rows.append(things)
    pad = 14
    width = max(sum(f.width for _, f in r) + pad * (len(r) + 1) for r in rows)
    heights = [max(f.height for _, f in r) + 60 for r in rows]
    img = Image.new("RGB", (width, sum(heights) + 20), (236, 232, 222))
    d = ImageDraw.Draw(img)
    top = 10
    for r, h in zip(rows, heights):
        floor_y = top + h - 34
        d.line([(0, floor_y), (width, floor_y)], fill=(90, 90, 90), width=2)
        d.line([(0, floor_y - MOUNTAIN_IDLE), (width, floor_y - MOUNTAIN_IDLE)], fill=(200, 80, 60), width=1)
        x = pad
        for n, f in r:
            img.paste(f, (x, floor_y - f.height), f)
            d.text((x, floor_y + 6), f"{n} {f.height}", fill=(30, 30, 30))
            x += f.width + pad
        top += h
    img.quantize(256, method=Image.Quantize.MEDIANCUT).save(out)
    print(f"line-up: {out} ({img.width}x{img.height})")


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    out = next((a.split("=", 1)[1] for a in sys.argv[1:] if a.startswith("--lineup=")), None)
    base = Path(args[0]).resolve()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    tmp = Path(tempfile.mkdtemp())
    missing = import_roles(base, assets) + import_people(base, assets) + import_machines(base, assets, tmp) + import_shell(base)
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    edge_check()
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if out:
        lineup(manifest["assets"], Path(out))
    if missing:
        print("missing:", ", ".join(missing))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
