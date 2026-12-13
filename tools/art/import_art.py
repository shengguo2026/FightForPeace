#!/usr/bin/env python3
"""Imports approved art from the shengguo2026/pictures checkout into the game.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_art.py ../pictures/FightForPeace

What it does, for every sheet listed below:
  * picks the approved file (APPROVED_VARIANTS.md: e.g. HERO-RIV-STAFF-B_v2.png),
  * scales the 1536x1024 sheet (3x2 cells of 512 px) to 75 % (cells of 384 px, so a
    standing adult drawn at ~400 px is ~300 px, the simulation's body height),
  * writes it as lossy WebP with alpha to apps/game/public/art/,
  * measures each cell's opaque bounds (`foot` is the lowest opaque row) and the sheet's
    ground line (`ground`, the median foot) so the renderer stands every pose on the
    fighter's ground point, and skips empty cells,
  * writes packages/platform/src/assets/manifest.json (logical asset id -> sheet).

Re-running it is deterministic for the same inputs. Requires Pillow.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from PIL import Image

import size_fixes  # tools/art is on the path: this script's own folder

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "apps/game/public/art"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"

SCALE = 0.75
COLS, ROWS = 3, 2
CELL = int(512 * SCALE)  # 384
ALPHA_MIN = 40
WEBP_QUALITY = 88

# Approved variants (APPROVED_VARIANTS.md): asset id -> file name actually used.
APPROVED = {
    "HERO-RIV-STAFF-B": "HERO-RIV-STAFF-B_v2.png",
    "ENM-LOOKOUT-REACT": "ENM-LOOKOUT-REACT_v2.png",
    # Full two-step walk cycles (v1 repeated half a cycle, so the limbs never swapped).
    "HERO-MTN-WALK": "HERO-MTN-WALK_v2.png",
    "HERO-WND-WALK": "HERO-WND-WALK_v2.png",
    "HERO-FIR-WALK": "HERO-FIR-WALK_v2.png",
    "HERO-RIV-WALK": "HERO-RIV-WALK_v4.png",
    # Run cycles with the legs and arms swapped in the second half (R9-R16, 2026-11-19).
    "HERO-MTN-RUN": "HERO-MTN-RUN_v2.png",
    "HERO-RIV-RUN": "HERO-RIV-RUN_v2_fit.png",
    "HERO-WND-RUN": "HERO-WND-RUN_v2.png",
    "HERO-FIR-RUN": "HERO-FIR-RUN_v2.png",
    "HERO-MTN-S3-RUN": "HERO-MTN-S3-RUN_v2.png",
    "HERO-RIV-S3-RUN": "HERO-RIV-S3-RUN_v2_fit.png",
    "HERO-FIR-S3-RUN": "HERO-FIR-S3-RUN_v2_fit.png",
    # R15: v2 had a smoky half-transparent background; v3 is clean, moved 40 px right in every
    # cell so the flight poses stay inside their cells (_v3_fit).
    "HERO-WND-S3-RUN": "HERO-WND-S3-RUN_v3_fit.png",
    # Lance sheets redrawn at one figure size in every cell (RD01, RD02, 2026-11-19), fitted
    # into their cells by tools/art/repack_cells.py (Wind 0.92, Fire 0.96).
    "HERO-WND-LANCE-A": "HERO-WND-LANCE-A_v2_fit.png",
    "HERO-FIR-LANCE-A": "HERO-FIR-LANCE-A_v2_fit.png",
    "HERO-MTN-LANCE": "HERO-MTN-LANCE_v2_fit.png",
    "HERO-RIV-LANCE": "HERO-RIV-LANCE_v2.png",
    # M33a (Guo 2026-12-13): the hook throw and the baton reach into the next cell; fitted
    # into their cells by tools/art/repack_cells.py (Liang hookstaff 0.82, Sheng 0.84, Liang
    # baton 1.0: pieces given back to their own cell).
    "HERO-LZ-HOOKSTAFF": "HERO-LZ-HOOKSTAFF_fit.png",
    "HERO-SHG-HOOKSTAFF": "HERO-SHG-HOOKSTAFF_fit.png",
    "HERO-LZ-BATON": "HERO-LZ-BATON_fit.png",
}

HEROES = {
    "mountain": ("heroes/mountain", "HERO-MTN"),
    "river": ("heroes/river", "HERO-RIV"),
    # M16: the Stage 2 twins (their Stage 1 weapon poses fall back to their own sheets).
    "wind": ("heroes/wind", "HERO-WND"),
    "fire": ("heroes/fire", "HERO-FIR"),
}
# Sheets a hero may lack without it being reported (the twins have no Stage 1 weapon sheets).
OPTIONAL_COMMON = {"staff-a", "staff-b", "handwheel", "staff-walk", "handwheel-walk", "back-throw", "run"}

# Movement and reaction sheets every founder has (logical id suffix -> sheet name suffix).
HERO_COMMON = {
    "idle": "IDLE",
    "walk": "WALK",
    # Double tap and hold (2026-11-18): the unarmed run cycle (codex_prompts_hero_run.md);
    # until delivered, a run plays the walk cycle faster.
    "run": "RUN",
    "jump": "JUMP",
    "dash": "DASH",
    "hurt": "HURT",
    "knockdown": "KNOCKDOWN",
    "guard": "GUARD",
    "exact-counter": "EXACT-COUNTER",
    "breaker-pickup": "BREAKER-PICKUP",
    "grab-throw": "GRAB-THROW",
    # Back-throw sheet (codex_prompts_stage2_back_throws.md, BT01: Wind so far); heroes
    # without it use pose 4 of GRAB-THROW.
    "back-throw": "BACK-THROW",
    "staff-a": "STAFF-A",
    "staff-b": "STAFF-B",
    "handwheel": "HANDWHEEL",
    # Armed walk cycles (codex_redo_walk_cycles.md); until delivered, armed walking steps
    # between two cells of the weapon sheet.
    "staff-walk": "STAFF-WALK",
    "handwheel-walk": "HANDWHEEL-WALK",
    # M16: every hero's shared Team Attack sheet (Confluence Strike).
    "team-attack": "TEAM-ATTACK",
}

# The training dummy and the Pressed Recruit share the recruit sheets (key "trainer").
ENEMIES = {
    "trainer": ("enemies/recruit", "ENM-RECRUIT", ["IDLE-WALK", "ATTACK", "REACT", "EXIT"]),
    "shield": ("enemies/shield", "ENM-SHIELD", ["IDLE-WALK", "ATTACK", "GUARD", "REACT", "EXIT"]),
    "runner": ("enemies/runner", "ENM-RUNNER", ["IDLE-WALK", "ATTACK", "AIR", "REACT", "EXIT"]),
    "overseer": ("enemies/overseer", "ENM-OVERSEER", ["IDLE-WALK", "ATTACK", "GRAB", "REACT", "EXIT"]),
    "lookout": ("enemies/lookout", "ENM-LOOKOUT", ["IDLE-WALK", "ATTACK", "REPOSITION", "REACT", "EXIT"]),
    "enforcer": (
        "enemies/enforcer",
        "ENM-ENFORCER",
        ["IDLE-WALK", "ATTACK-A", "ATTACK-B", "ARMOR", "REACT", "EXIT"],
    ),
    "commander": (
        "enemies/commander",
        "ENM-COMMANDER",
        ["IDLE-WALK", "ATTACK-A", "ATTACK-B", "ATTACK-C", "PHASE", "STAGGER", "REACT", "REACT-P2", "EXIT", "EXIT-P2"],
    ),
    # M19 Stage 2 roles (difficulty variants share their base kit's sheets).
    "claimhand": (
        "enemies/claimhand",
        "ENM-CLAIMHAND",
        ["IDLE-WALK", "ATTACK-A", "ATTACK-B", "WEAPON", "REACT", "EXIT"],
    ),
    "glassrunner": ("enemies/glassrunner", "ENM-GLASSRUNNER", ["IDLE-RUN", "ATTACK", "AIR", "REACT", "EXIT"]),
    "reaver": ("enemies/reaver", "ENM-REAVER", ["IDLE-WALK", "ATTACK", "GRAB", "REACT", "EXIT"]),
    "marauder": (
        "enemies/marauder",
        "ENM-MARAUDER",
        ["IDLE-WALK", "AIM", "ATTACK", "DISARM", "REACT", "EXIT"],
    ),
    "saboteur": (
        "enemies/saboteur",
        "ENM-SABOTEUR",
        ["IDLE-WALK", "ATTACK", "BREACH", "GRENADE", "REACT", "EXIT"],
    ),
    "rider": (
        "enemies/rider",
        "ENM-RIDER",
        ["ON-FOOT", "EXIT", "MOUNT-RIDE", "MOUNT-ATTACK", "MOUNT-STABILITY"],
    ),
    "enforcer2": (
        "enemies/enforcer2",
        "ENM-ENFORCER2",
        ["IDLE-WALK", "ATTACK-A", "ATTACK-B", "STANCE", "REACT", "EXIT"],
    ),
    "signalman": ("enemies/signalman", "ENM-SIGNALMAN", ["IDLE-WALK", "ATTACK", "CALLS", "REACT", "EXIT"]),
    "marek": (
        "enemies/marek",
        "ENM-MAREK",
        [
            "IDLE-WALK", "MOUNTED", "MOUNTED-BREAK", "ARMED-A", "ARMED-B", "ARMED-REACT", "PHASE",
            "UNBOUND-IDLE-WALK", "UNBOUND-A", "UNBOUND-B", "UNBOUND-C", "SCORCHED", "REACT", "STAGGER",
            "EXIT-SURRENDER", "EXIT-CAPTURE",
        ],
    ),
}

# Stage 1 areas (environments/stage1): far, middle, floor and foreground layers, plus the
# full plate. A seamless `_tiled` variant is used where one was delivered.
STAGE1_AREAS = ["fields", "bridge", "mill", "canal", "courtyard", "sluice"]
STAGE1_LAYERS = ["FAR", "MID", "FLOOR", "FG", "PLATE"]
BG_QUALITY = 80
# Areas whose arena is drawn on the full plate (the Commander fights on the Sluice PLATE).
PLATE_AREAS = {"sluice"}

PROPS = ["WORKSTAFF", "HANDWHEEL", "SLUICEBOARDS", "IMPACT-HAZARD", "FOOD", "BARRICADE"]

# Logical id prefixes owned by tools/art/import_media.py (M13).
MEDIA_PREFIXES = {"cine", "story", "mus", "sfx", "vfx"}

# M9 non-combatants: the two coerced workers of the Stage 1 rescue (pose sheets).
NPCS = {
    "worker-a": "NPC-WORKER-A",
    "worker-b": "NPC-WORKER-B",
    # M19: Tomas Rell, the story NPC of Marek's greenhouse (frail guest, then exposed).
    "tomas-frail": "NPC-TOMAS-FRAIL",
    "tomas-exposed": "NPC-TOMAS-EXPOSED",
}


def action_ids(hero: str) -> list[tuple[str, str]]:
    """(category, action id) for every action of a hero, read from its YAML file."""
    out = []
    category = None
    for line in (ROOT / f"packages/data/heroes/{hero}.yaml").read_text(encoding="utf-8").splitlines():
        s = line.strip()
        if s.startswith("- id:") and line.startswith("  - id:"):
            current = s.split(":", 1)[1].strip()
            category = None
            out.append([None, current])
        elif s.startswith("category:") and out and out[-1][0] is None and category is None:
            category = s.split(":", 1)[1].strip()
            out[-1][0] = category
    return [(c, i) for c, i in out]


def cell_info(img: Image.Image, w: int = CELL) -> list[dict | None]:
    cells = []
    alpha = img.getchannel("A").point(lambda v: 255 if v >= ALPHA_MIN else 0)
    for r in range(ROWS):
        for c in range(COLS):
            box = alpha.crop((c * w, r * CELL, (c + 1) * w, (r + 1) * CELL)).getbbox()
            if box is None:
                cells.append(None)
                continue
            x0, y0, x1, y1 = box
            cells.append({"x0": x0, "y0": y0, "x1": x1, "foot": y1})
    return cells


# Sheets whose figures were drawn over the row line (feet of the top row spill into the
# bottom row's cells): each figure is cut at the gap between them, scaled to fit, and
# stood on a common foot line inside its own cell. Values are the scale factors.
REFIT = {"wind-idle": 0.92, "wind-walk": 0.92, "wind-dash": 1.0}
REFIT_FOOT = 490  # source pixels from the top of a 512 cell


def refit(img: Image.Image, scale: float) -> Image.Image:
    src_cell = 512
    alpha = img.getchannel("A").point(lambda v: 255 if v >= ALPHA_MIN else 0)
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    for c in range(COLS):
        x0, x1 = c * src_cell, (c + 1) * src_cell
        # The empty row nearest the row line splits this column's two figures.
        band = alpha.crop((x0, 0, x1, img.height))
        rows = [band.crop((0, y, src_cell, y + 1)).getbbox() is None for y in range(img.height)]
        split = min(
            (y for y in range(src_cell - 64, src_cell + 64) if rows[y]),
            key=lambda y: abs(y - src_cell),
            default=src_cell,
        )
        for r, (top, bottom) in enumerate(((0, split), (split, img.height))):
            part = img.crop((x0, top, x1, bottom))
            box = part.getchannel("A").point(lambda v: 255 if v >= ALPHA_MIN else 0).getbbox()
            if box is None:
                continue
            fig = part.crop(box)
            w, h = round(fig.width * scale), round(fig.height * scale)
            fig = fig.resize((w, h), Image.Resampling.LANCZOS)
            cx = x0 + (box[0] + box[2]) // 2
            out.alpha_composite(fig, (max(x0, min(x1 - w, cx - w // 2)), r * src_cell + REFIT_FOOT - h))
    return out


# Sheets whose figure was drawn at another size than the hero's idle sheet: the draw scale
# the renderer applies so a hero keeps one size across poses (measured by eye against the
# idle sheet, head and shoulders over a common foot line). Wind and Fire are consistent.
SHEET_SCALE = {
    "mountain-staff-a": 1.13,
    "mountain-staff-b": 1.13,
    "mountain-handwheel": 1.04,
    "mountain-guard": 0.88,
    "mountain-exact-counter": 0.88,
    "mountain-breaker-pickup": 0.88,
    "mountain-hurt": 0.88,
    "mountain-grab-throw": 0.92,
    "mountain-team-attack": 0.95,
    "mountain-walk": 0.95,
    # Run cycles (2026-11-18): drawn 10-17 % taller than the walks; scaled to the walk
    # height less 3 % for the forward lean.
    "mountain-run": 0.88,
    "river-run": 0.87,
    "wind-run": 0.95,
    "fire-run": 0.88,
    "fire-walk": 0.9,
    "mountain-staff-walk": 0.92,
    "mountain-handwheel-walk": 0.86,
    "river-staff-walk": 0.88,
    "river-handwheel-walk": 0.88,
    "river-walk": 0.88,
    "river-handwheel": 0.95,
    "wind-staff-a": 1.06,
    "wind-staff-b": 1.06,
    "wind-handwheel": 1.04,
    "wind-staff-walk": 0.96,
    "wind-handwheel-walk": 0.96,
    "wind-back-throw": 0.96,
    "fire-staff-a": 0.95,
    "fire-staff-b": 0.95,
    "fire-staff-walk": 0.88,
    "fire-handwheel-walk": 0.89,
    # Action poses drawn larger or smaller than the idle sheet (head size matched to idle).
    "mountain-stone-shoulder": 0.91,
    "mountain-dash": 0.82,
    "mountain-faultline-reap": 0.88,
    "mountain-brace-elbow": 0.87,
    "mountain-rafter-palm": 0.85,
    "mountain-masons-touch": 0.83,
    "mountain-stonewake-palm": 0.79,
    "mountain-stonefall-knee": 0.79,
    "mountain-rampart-charge": 0.75,
    "mountain-lockgate-press": 0.71,
    "river-current-crescent": 0.91,
    "river-rising-eddy": 0.89,
    "river-grab-throw": 0.89,
    "river-exact-counter": 0.88,
    "river-ebbstep-return": 0.86,
    "river-reed-tap": 0.85,
    "river-breaker-pickup": 0.85,
    "river-floodline-passage": 0.83,
    "river-dash": 0.83,
    "river-turning-current": 0.82,
    "river-reedwing-tap": 0.78,
    "wind-updraft-release": 1.23,
    "wind-northwind-rise": 1.15,
    "wind-featherline-check": 0.88,
    "wind-jump": 0.88,
    "wind-dash": 0.86,
    "fire-rising-cast": 1.16,
    "fire-cinder-check": 0.89,
    "fire-wardens-crucible": 0.89,
    "fire-pressure-seal": 0.88,
    "fire-ashline-reap": 0.87,
    "fire-flare-shift": 0.81,
    "mountain-settling-palm": 0.74,
    "mountain-low-bank-sweep": 0.78,
    "mountain-gatebreaker-advance": 0.86,
    "river-ebb-heel": 0.84,
    "river-waterspout-rise": 0.9,
    "river-gale-wheel": 0.92,
    "river-tempest-crossing": 0.92,
    "river-skipping-current": 0.9,
    "river-hurt": 0.88,
    "river-guard": 0.94,
}


WIDEN_MARGIN = 6


def widen(img: Image.Image) -> tuple[Image.Image, int]:
    """Gives each pose of a sheet whose poses reach past the cell borders a wider cell (2026-11-29).

    Long weapons (the Quarry Hookstaff's sweep, thrust and throw) were drawn wider than a
    cell, so a grid cut showed a stray boot or staff end of the next pose beside the hero
    (Guo, Wind against Garran) and cut the pose itself. Every pose piece (connected
    component) goes to the cell holding its centre and keeps its place against that cell's
    centre; the cells grow on both sides, the same for all, until every pose fits. Nothing is
    scaled, so the figure keeps its size and its foot point. Needs opencv-python-headless.
    """
    import cv2  # noqa: PLC0415 (only this step needs it)
    import numpy as np  # noqa: PLC0415

    im = np.array(img)
    solid = (im[:, :, 3] >= ALPHA_MIN).astype(np.uint8)
    n, lab, _, cen = cv2.connectedComponentsWithStats(cv2.dilate(solid, np.ones((5, 5), np.uint8)))
    owner = np.array([-1] + [int(cen[i][1] // CELL) * COLS + int(cen[i][0] // CELL) for i in range(1, n)])
    cell_of = owner[lab]
    ink = im[:, :, 3] > 0
    pad = 0
    for c in range(COLS * ROWS):
        ys, xs = np.nonzero((cell_of == c) & ink)
        if len(xs) == 0:
            continue
        if ys.min() < (c // COLS) * CELL or ys.max() >= (c // COLS + 1) * CELL:
            raise SystemExit(f"pose {c} crosses a row line: widen() moves poses sideways only")
        left = xs.min() - (c % COLS) * CELL
        pad = max(pad, int(-left), int(xs.max() + 1 - (c % COLS + 1) * CELL))
    pad = -(-(pad + WIDEN_MARGIN) // 8) * 8 if pad > 0 else 0
    w = CELL + 2 * pad
    out = np.zeros((ROWS * CELL, COLS * w, 4), np.uint8)
    for c in range(COLS * ROWS):
        ys, xs = np.nonzero((cell_of == c) & ink)
        out[ys, xs + (c % COLS) * (w - CELL) + pad] = im[ys, xs]
    return Image.fromarray(out), w


# Guo 2026-12-13 (M33b): sheets whose poses reach into the next cell (weapon sweeps, thrusts
# and throws), found by scanning every hero sheet for poses crossing a cell border. Always
# imported with wider cells (widen), whichever importer converts them.
WIDE_NAMES = {
    "fire-s3-staff-b",
    "fire-staff-b",
    "liang-zhen-axe",
    "liang-zhen-hammer",
    "liang-zhen-handwheel",
    "liang-zhen-heavy",
    "liang-zhen-hike",
    "liang-zhen-hookpole",
    "liang-zhen-lance-a",
    "liang-zhen-staff-b",
    "liang-zhen-tireiron",
    "liang-zhen-utilhook",
    "wind-s3-tailwind-chase",
    "young-sheng-guo-axe",
    "young-sheng-guo-hammer",
    "young-sheng-guo-hike",
    "young-sheng-guo-hookpole",
    "young-sheng-guo-lance-a",
    "young-sheng-guo-staff-b",
    "young-sheng-guo-tireiron",
    "young-sheng-guo-utilhook",
    "mountain-base-hookstaff",
    "river-base-hookstaff",
    "wind-base-hookstaff",
    "fire-base-hookstaff",
}


def convert(src: Path, name: str, wide: bool = False) -> dict:
    img = Image.open(src).convert("RGBA")
    if img.size != (1536, 1024):
        raise SystemExit(f"{src}: expected a 1536x1024 sheet, got {img.size}")
    if name in REFIT:
        img = refit(img, REFIT[name])
    img = img.resize((COLS * CELL, ROWS * CELL), Image.Resampling.LANCZOS)
    w = CELL
    if wide or name in WIDE_NAMES:
        img, w = widen(img)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out = OUT_DIR / f"{name}.webp"
    img.save(out, "WEBP", quality=WEBP_QUALITY, alpha_quality=90, method=6)
    cells = cell_info(img, w)
    feet = sorted(c["foot"] for c in cells if c)
    # The sheet's ground line: the median foot. Standing cells sit on it; jumps and
    # launches keep the lift they were drawn with.
    ground = feet[len(feet) // 2] if feet else CELL
    sheet = {"cols": COLS, "rows": ROWS, "cell": CELL, "ground": ground, "cells": cells}
    if w != CELL:
        sheet["w"] = w
    if name in SHEET_SCALE:
        sheet["scale"] = SHEET_SCALE[name]
    return {"url": f"art/{name}.webp", "sheet": sheet}


def convert_layer(src: Path, name: str, tiled: bool) -> dict:
    img = Image.open(src).convert("RGBA")
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out = OUT_DIR / f"{name}.webp"
    opaque = img.getchannel("A").getextrema()[0] == 255
    img.save(out, "WEBP", quality=BG_QUALITY, alpha_quality=85, method=6, exact=not opaque)
    box = img.getchannel("A").point(lambda v: 255 if v >= ALPHA_MIN else 0).getbbox()
    top, bottom = (box[1], box[3]) if box else (0, img.size[1])
    return {
        "url": f"art/{name}.webp",
        "layer": {"w": img.size[0], "h": img.size[1], "top": top, "bottom": bottom, "tiled": tiled},
    }


def source(base: Path, folder: str, stem: str) -> Path | None:
    name = APPROVED.get(stem, f"{stem}.png")
    p = base / folder / name
    return p if p.exists() else None


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    base = Path(sys.argv[1]).resolve()
    assets: dict[str, dict] = {}
    missing: list[str] = []
    for hero, (folder, prefix) in HEROES.items():
        for key, suffix in HERO_COMMON.items():
            p = source(base, folder, f"{prefix}-{suffix}")
            if p is None:
                if key not in OPTIONAL_COMMON:
                    missing.append(f"{prefix}-{suffix}")
                continue
            assets[f"hero.{hero}.sheet.{key}"] = convert(p, f"{hero}-{key}")
        for category, action in action_ids(hero):
            p = source(base, folder, f"{prefix}-{action.upper()}")
            if p is None:
                continue  # drawn from a shared sheet (counter, grabs) or still a placeholder
            assets[f"hero.{hero}.pose.{category}.{action}"] = convert(p, f"{hero}-{action}")
    for enemy, (folder, prefix, sheets) in ENEMIES.items():
        for suffix in sheets:
            p = source(base, folder, f"{prefix}-{suffix}")
            if p is None:
                missing.append(f"{prefix}-{suffix}")
                continue
            assets[f"enemy.{enemy}.sheet.{suffix.lower()}"] = convert(p, f"{enemy}-{suffix.lower()}")
    for prop in PROPS:
        p = source(base, "props", f"PROP-{prop}")
        if p is None:
            missing.append(f"PROP-{prop}")
            continue
        assets[f"prop.{prop.lower()}"] = convert(p, f"prop-{prop.lower()}")
    for key, stem in NPCS.items():
        p = source(base, "npcs", stem)
        if p is None:
            missing.append(stem)
            continue
        assets[f"npc.{key}.sheet"] = convert(p, f"npc-{key}")
    for area in STAGE1_AREAS:
        for layer in STAGE1_LAYERS:
            stem = f"ENV-{area.upper()}-{layer}"
            folder = "environments/stage1"
            if layer == "PLATE" and area not in PLATE_AREAS:
                continue
            tiled = source(base, folder, f"{stem}_tiled") if layer != "PLATE" else None
            p = tiled or source(base, folder, stem)
            if p is None:
                if layer != "PLATE":
                    missing.append(stem)
                continue
            key = f"bg.stage1.{area}.{layer.lower()}"
            assets[key] = convert_layer(p, f"bg-{area}-{layer.lower()}", tiled is not None)
    # M13: media entries (clips, stills, music, sounds, effect sheets) come from
    # import_media.py; keep them when the sprite sheets are re-imported.
    if MANIFEST.exists():
        for key, entry in json.loads(MANIFEST.read_text(encoding="utf-8"))["assets"].items():
            if key.split(".")[0] in MEDIA_PREFIXES and key not in assets:
                assets[key] = entry
    manifest = {"version": 2, "assets": dict(sorted(assets.items()))}
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    # Keep the manifest in the repository's Prettier style (best effort).
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    total = sum(f.stat().st_size for f in OUT_DIR.glob("*.webp"))
    print(f"{len(assets)} sheets, {total / 1e6:.1f} MB in {OUT_DIR.relative_to(ROOT)}")
    if missing:
        print("missing:", ", ".join(missing))


if __name__ == "__main__":
    main()
