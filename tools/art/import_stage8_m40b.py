#!/usr/bin/env python3
"""M40b: imports Stage 8 art batches B4 (people), B5 (Wenshou's two new effects) and B7 (props),
the Response Staff's floor picture and the backdrop layers of the four M40b places, for the M40 Lab
rooms (M40b plan, "Art"; lessons W2, AD1, AS1, AW5, AX5).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage8_m40b.py ../pictures/FightForPeace [--lineup=docs/art/m40b-lineup.png]

What it does (codex_prompts_stage8.md Part B, the approved "Use" files #142 to #170 of
APPROVED_VARIANTS.md; the `_flow` originals are not used):
  * B4 people at the M40a scale: every walk fitted by its median cell against Mountain's idle
    (296 px; Damon and Han 0.97 as on their M40a sheets, everyone else 1.0); Damon's and Han's
    custody sheets by cell 3 (wrists in the strap, standing), the cohort states by cell 2 (the
    standing employee), Ye Qing by cell 5 (standing). The portrait and expression sheets go to
    art/shell.
  * B5: Wenshou's Stage 8 actions (2 x 2: Evacuation Guidance, Recovery Relay, suppressed, the
    warned suppression) at the drive loop's scale, as the Stage 7 actions.
  * B7 props (3 x 2 at 75 %, drawn at in-game size against a 400 px adult): atrium, services,
    archive, data, yard, command, the two breakable sheets (cells 0 to 2 and 3 to 5 each one object
    Intact, Damaged, Broken) and the provisions.
  * `prop.s8-equipment`: the Response Staff at full length (0) and the sidearm (1), the compact
    automatic loaded (2) and empty (3) and the concussion capsule (4), keyed out of the opaque
    PROP-S8-EQUIPMENT sheet (#009) and laid flat at their floor size.
  * The four layers of the M40b places (`bg.stage8.<place>.<layer>`: entry, atrium, services,
    carewing); the other places come with the milestones that use them.

Every sheet goes through the defringe pass (lesson AW5) and is listed in stage8_targets.txt; the
props and Wenshou then pass the edge check. Each person's head width is printed pose by pose (rows
10 to 26 below the crown, lesson AX5; more than 6 % off the fit cell is flagged). Other manifest
entries are kept. Requires Pillow and numpy (and scipy for the enclosed gaps of the automatic).
"""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import size_fixes  # noqa: E402
import import_art  # noqa: E402
import import_stage2  # noqa: E402
from import_medicineroad import MOUNTAIN_IDLE, drawn  # noqa: E402
from import_roadbetween_heroes import defringe as ring  # noqa: E402
from import_vanishingsurvey import keyed, seat3x2  # noqa: E402
from import_stage7_m39b import clear_holes, upright_height  # noqa: E402
from import_stage8 import head_width  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "apps/game/public"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
TARGETS = ROOT / "tools/art/stage8_targets.txt"
IDLE = "hero.mountain.s3.sheet.idle"
DRIVE = "robot.wenshou.drive"
OLDER = 0.97

# (manifest key, file, fit cell or "walk", adults tall).
PEOPLE = [
    ("npc.s8-damon.custody", "NPC-S8-DAMON-CUSTODY.png", 3, OLDER),
    ("npc.s8-damon.escort-walk", "NPC-S8-DAMON-ESCORT-WALK.png", "walk", OLDER),
    ("npc.s8-han.walk", "NPC-S8-HAN-WALK.png", "walk", OLDER),
    ("npc.s8-han.custody", "NPC-S8-HAN-CUSTODY.png", 3, OLDER),
    ("npc.s8-han.escort-walk", "NPC-S8-HAN-ESCORT-WALK.png", "walk", OLDER),
    ("npc.s8-visitor.walk", "NPC-S8-VISITOR-WALK.png", "walk", 1.0),
    ("npc.s8-student.walk", "NPC-S8-STUDENT-WALK.png", "walk", 1.0),
    ("npc.s8-employee.walk", "NPC-S8-EMPLOYEE-WALK.png", "walk", 1.0),
    ("npc.s8-care.walk", "NPC-S8-CARE-WALK.png", "walk", 1.0),
    # The care worker pushing the chair is the upright figure; her walk sets the cell height.
    ("npc.s8-assisted.loop", "NPC-S8-ASSISTED-LOOP.png", "walk", 1.0),
    ("npc.s8-analyst.walk", "NPC-S8-ANALYST-WALK.png", "walk", 1.0),
    ("npc.s8-clerk.walk", "NPC-S8-CLERK-WALK.png", "walk", 1.0),
    ("npc.s8-cohort.states", "NPC-S8-COHORT-STATES.png", 2, 1.0),
    ("npc.s8-yeqing.sheet", "NPC-S8-YEQING.png", 5, 1.0),
]
MACHINES = [("robot.wenshou.s8-actions", "VEH-S8-ROBOT-ACTIONS.png", DRIVE)]
PROPS = [
    ("prop.s8-atrium", "PROP-S8-ATRIUM.png"),
    ("prop.s8-services", "PROP-S8-SERVICES.png"),
    ("prop.s8-archive", "PROP-S8-ARCHIVE.png"),
    ("prop.s8-data", "PROP-S8-DATA.png"),
    ("prop.s8-yard", "PROP-S8-YARD.png"),
    ("prop.s8-command", "PROP-S8-COMMAND.png"),
    ("prop.s8-breaka", "PROP-S8-BREAK-A.png"),
    ("prop.s8-breakb", "PROP-S8-BREAK-B.png"),
    ("prop.s8-food", "PROP-S8-FOOD.png"),
]
# The opaque reference sheet (#009, 1536 x 1024 after Claude's Lanczos scale): (box, longest side
# in play px at 75 %). The staff as long as the hiking staff on the floor; the arms as in M39b.
EQUIPMENT_SRC = "props/PROP-S8-EQUIPMENT.png"
EQUIPMENT = [
    ((395, 175, 1022, 285), 360),
    ((395, 365, 625, 512), 150),
    ((640, 355, 985, 550), 300),
    ((1003, 355, 1350, 495), 300),
    ((1370, 365, 1472, 518), 80),
]
SHELL = [
    ("npcs/NPC-S8-PORTRAITS.png", "portraits-s8-cast", 768, 88),
    ("npcs/NPC-S8-LEADER-EXPRESSIONS.png", "portraits-s8-leaders", 768, 88),
]
PLACES = {"entry": "ENTRY", "atrium": "ATRIUM", "services": "SERVICES", "carewing": "CAREWING"}
LAYERS = ["FAR", "MID", "FLOOR", "FG"]
prov = import_stage2.provenance
NOTE = "defringe pass (tools/art/defringe_env.py)"


def name_of(key: str) -> str:
    return key.replace(".", "-").replace("-sheet", "")


def import_people(base: Path, assets: dict) -> list[str]:
    missing: list[str] = []
    for key, file, cell, adults in PEOPLE:
        rel = f"npcs/{file}"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        src = ring(base / rel)
        e = import_art.convert(src, name_of(key))
        target = adults * MOUNTAIN_IDLE
        e["sheet"]["scale"] = round(target / max(1, upright_height(e, cell)), 3)
        print(f"{key}: {cell} -> {round(target)} px (scale {e['sheet']['scale']})")
        edits = "light outer ring dropped by Claude" if src != base / rel else None
        assets[key] = prov(e, rel, tool="Google Flow", edits=edits)
    return missing


def import_machines(base: Path, assets: dict) -> list[str]:
    missing: list[str] = []
    for key, file, like in MACHINES:
        rel = f"vehicles/{file}"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_stage2.grid_sheet(ring(base / rel), name_of(key), 2, 2, False)
        e["sheet"]["scale"] = assets[like]["sheet"].get("scale", 1)
        print(f"{key}: scale {e['sheet']['scale']} ({like})")
        assets[key] = prov(e, rel, tool="Google Flow", edits="light outer ring dropped by Claude; 75 %")
    return missing


def import_props(base: Path, assets: dict, tmp: Path) -> list[str]:
    missing: list[str] = []
    for key, file in PROPS:
        rel = f"props/{file}"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_stage2.grid_sheet(ring(base / rel), name_of(key), 3, 2, False)
        assets[key] = prov(e, rel, tool="Google Flow", edits="light outer ring dropped by Claude; 75 %")
        print(key)
    if not (base / EQUIPMENT_SRC).exists():
        return missing + [EQUIPMENT_SRC]
    parts: list[Image.Image | None] = []
    for box, long in EQUIPMENT:
        p = clear_holes(keyed(base / EQUIPMENT_SRC, box))
        k = long / import_art.SCALE / max(p.width, p.height)
        parts.append(p.resize((round(p.width * k), max(1, round(p.height * k))), Image.Resampling.LANCZOS))
    out = tmp / "PROP-S8-EQUIPMENT.png"
    seat3x2(parts + [None] * (6 - len(parts)), out)
    e = import_stage2.grid_sheet(out, "prop-s8-equipment", 3, 2, False)
    assets["prop.s8-equipment"] = prov(
        e,
        EQUIPMENT_SRC,
        tool="Google Flow",
        edits="the Response Staff, the sidearm, the automatic (loaded, empty) and the concussion capsule keyed out by Claude; 75 %",
    )
    print("prop.s8-equipment")
    return missing


# Playtest M40b, second round (Guo 2026-12-29: "too many foreground occluders"): foreground
# pieces taken out, as (place, [(x0, y0, x1, y1), ...]) boxes on the 1536 x 1024 layer.
FG_CUTS = {
    # The wooden pillar and the balcony (the leaves and the planter stay).
    "atrium": [(0, 0, 640, 1024)],
    # The stone pillar, the beam with its brackets, and the paper lantern with its cord (the
    # potted plant stays).
    "services": [(0, 0, 1536, 90), (0, 0, 380, 1024), (0, 70, 570, 200), (1270, 76, 1536, 515)],
}


def cut_fg(path: Path, boxes: list[tuple[int, int, int, int]]) -> None:
    im = Image.open(path).convert("RGBA")
    clear = Image.new("RGBA", im.size, (0, 0, 0, 0))
    for box in boxes:
        im.paste(clear.crop(box), box[:2])
    im.save(path, "WEBP", quality=import_art.BG_QUALITY, alpha_quality=85, method=6, exact=False)


def dry_channel(path: Path) -> None:
    """Playtest M40b (Guo 2026-12-29: "should the people walk on water?"): the Atrium floor's
    water channel crossed the walkable band, so people and heroes walked over it. The floor keeps
    the marble below the channel (rows from 330 of 1024), stretched back to its height."""
    im = Image.open(path).convert("RGB")
    w, h = im.size
    top = round(h * 330 / 1024)
    im.crop((0, top, w, h)).resize((w, h), Image.LANCZOS).save(
        path, "WEBP", quality=import_art.BG_QUALITY, method=6
    )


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
            edits = None
            if place == "atrium" and layer == "FLOOR":
                dry_channel(PUBLIC / entry["url"])
                edits = "the water channel taken out of the walkable floor by Claude (playtest M40b)"
            if layer == "FG" and place in FG_CUTS:
                cut_fg(PUBLIC / entry["url"], FG_CUTS[place])
                edits = "foreground pillar, balcony and lantern taken out by Claude (playtest M40b)"
            assets[f"bg.stage8.{place}.{layer.lower()}"] = prov(
                entry, f"{folder}/{p.name}", tool="Google Flow", edits=edits
            )
        print(f"bg.stage8.{place}")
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


def sheet_names() -> list[str]:
    return (
        [name_of(k) for k, *_ in PEOPLE]
        + [name_of(k) for k, *_ in MACHINES]
        + [name_of(k) for k, _ in PROPS]
        + ["prop-s8-equipment"]
        + [f"bg-s8-{p}-{l}" for p in ("entry", "atrium", "services", "carewing") for l in ("mid", "fg")]
    )


def defringe_all(assets_keys: list[str]) -> None:
    """Lesson AW5: every new sheet through the defringe pass, then the edge check on the props and
    Wenshou (checklist item 28)."""
    names = sheet_names()
    have = [n for n in TARGETS.read_text(encoding="utf-8").split() if n] if TARGETS.exists() else []
    TARGETS.write_text("\n".join(sorted(set(have) | set(names))) + "\n", encoding="utf-8")
    tool = str(ROOT / "tools/art/defringe_env.py")
    subprocess.run([sys.executable, tool, *[f"{n}.webp" for n in names]], cwd=ROOT, check=True)
    clean = [name_of(k) for k, *_ in MACHINES] + [name_of(k) for k, _ in PROPS] + ["prop-s8-equipment"]
    subprocess.run([sys.executable, tool, "--check", *[f"{n}.webp" for n in clean]], cwd=ROOT, check=False)
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    for key in assets_keys:
        p = manifest["assets"].get(key, {}).get("provenance")
        if p is not None and "defringe" not in p.get("edits", ""):
            p["edits"] = f"{p['edits']}; {NOTE}" if p.get("edits") else NOTE
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")


def heads(assets: dict) -> None:
    for key, _, cell, _ in PEOPLE:
        if key not in assets or key == "npc.s8-assisted.loop":
            continue
        cells = assets[key]["sheet"]["cells"]
        ws = [head_width(drawn(assets, key, i)) if c else 0 for i, c in enumerate(cells)]
        base = ws[0 if cell == "walk" else int(cell)] or 1
        flags = [f"{i}:{w}{' !' if w and abs(w / base - 1) > 0.06 else ''}" for i, w in enumerate(ws)]
        print(f"  head {key}: {' '.join(flags)}")


def lineup(assets: dict, out: Path) -> None:
    def row(items: list[tuple[str, str, int]]) -> list[tuple[str, Image.Image]]:
        r = [("Mountain", drawn(assets, IDLE))]
        r += [(n, drawn(assets, k, c)) for n, k, c in items if k in assets and assets[k]["sheet"]["cells"][c]]
        return r

    walks = [(k.split(".")[1].replace("s8-", ""), k, 0) for k, _, c, _ in PEOPLE if c == "walk"]
    leaders = [(f"damon {c}", "npc.s8-damon.custody", c) for c in range(6)]
    leaders += [(f"han {c}", "npc.s8-han.custody", c) for c in range(6)]
    states = [(f"cohort {c}", "npc.s8-cohort.states", c) for c in range(6)]
    states += [(f"ye qing {c}", "npc.s8-yeqing.sheet", c) for c in range(6)]
    robot = [("drive", DRIVE, 0)] + [(f"s8 act {c}", "robot.wenshou.s8-actions", c) for c in range(4)]
    atr = [(f"atrium {c}", "prop.s8-atrium", c) for c in range(6)]
    atr += [(f"services {c}", "prop.s8-services", c) for c in range(6)]
    brk = [(f"breaka {c}", "prop.s8-breaka", c) for c in range(6)]
    brk += [(f"breakb {c}", "prop.s8-breakb", c) for c in range(6)]
    rest = [(f"food {c}", "prop.s8-food", c) for c in range(4)]
    rest += [(f"equip {c}", "prop.s8-equipment", c) for c in range(5)]
    rows = [row(walks[:6]), row(walks[6:]), row(leaders), row(states), row(robot), row(atr), row(brk), row(rest)]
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
        d.line([(0, floor_y - round(OLDER * MOUNTAIN_IDLE)), (width, floor_y - round(OLDER * MOUNTAIN_IDLE))], fill=(60, 120, 200), width=1)
        x = pad
        for n, f in r:
            img.paste(f, (x, floor_y - f.height), f)
            d.text((x, floor_y + 6), f"{n} {f.height}", fill=(30, 30, 30))
            x += f.width + pad
        top += h
    d.text((6, 2), "red: 296 px (Mountain idle)   blue: 287 px (0.97, Damon and Han)", fill=(30, 30, 30))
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
    missing = (
        import_people(base, assets)
        + import_machines(base, assets)
        + import_props(base, assets, tmp)
        + import_backdrops(base, assets)
        + import_shell(base)
    )
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    layers = [f"bg.stage8.{p}.{l}" for p in ("entry", "atrium", "services", "carewing") for l in ("mid", "fg")]
    defringe_all(
        [k for k, *_ in PEOPLE] + [k for k, *_ in MACHINES] + [k for k, _ in PROPS] + ["prop.s8-equipment"] + layers
    )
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
