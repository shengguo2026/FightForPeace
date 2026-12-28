#!/usr/bin/env python3
"""M39b: imports Stage 7 art batches B5 to B8 and the twelve places' backdrop layers for the M39
Lab rooms (M39b plan, "Art"; lessons W2, AD1, AL3, AR4, AS1, AT4).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage7_m39b.py ../pictures/FightForPeace [--lineup=docs/art/m39b-lineup.png]

What it does (codex_prompts_stage7.md Part B, the approved "Use" files #167 to #195 and #198 to
#245 of APPROVED_VARIANTS.md; the `_flow` originals are not used):
  * B5 people: the seven witness walks, the witness states and Kong Rui's sheet and walk, fitted
    to adult heights against Mountain's idle (296 px; Xie Huiyin 0.95, the others 1.0, every walk
    by its median cell), and Tomas's Stage 7 handover and escorted walk at 1.0 like his Stage 3
    sheet. The two portrait sheets go to art/shell.
  * B6 machines: Wenshou's actions and states (2 x 2) at the drive loop's scale; the cargo bike's
    states, the courier's bike, the freight cart loop, the pallet lift and the van (2 x 2) at the
    cargo-bike ride's scale (each sheet was refit to the riding sheets' 560 px bike).
  * B7 and B8 props (3 x 2 at 75 %, an adult 300 px as drawn): the consultancy, freight, Forum,
    archive and city props and the provisions; the two breakable sheets, whose cells hold each
    object Intact, Damaged and Broken left to right, are cut into three state sheets each
    (`prop.s7-breaka`, `-damaged`, `-broken`; cell 5 of the intact sheet is the fragment).
  * The Control Baton's floor picture (`prop.s7-weapons` 0 open, 1 closed), keyed out of the
    opaque reference sheet (#009) and laid flat at the size of the Stage 4 baton.
  * The four layers of the twelve Stage 7 places (`bg.stage7.<place>.<layer>`).

Every prop sheet and machine sheet passes the edge check of `defringe_env.py --check`
(checklist item 28, lesson AS1); people sheets made on a light background have their light outer
ring dropped (lesson AR4). Other manifest entries are kept. Requires Pillow and numpy.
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
from import_medicineroad import MOUNTAIN_IDLE, drawn, height  # noqa: E402
from import_roadbetween_heroes import defringe  # noqa: E402
from import_vanishingsurvey import keyed, seat3x2  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "apps/game/public"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
IDLE = "hero.mountain.s3.sheet.idle"
DRIVE = "robot.wenshou.drive"
CBIKE = "hero.mountain.s3.sheet.cbike-ride"

# (manifest key, file, fit cell or "walk", adults tall).
PEOPLE = [
    ("npc.s7-auditor.walk", "NPC-S7-AUDITOR-WALK.png", "walk", 1.0),
    ("npc.s7-staff.walk", "NPC-S7-STAFF-WALK.png", "walk", 1.0),
    ("npc.s7-analyst.walk", "NPC-S7-ANALYST-WALK.png", "walk", 1.0),
    ("npc.s7-dispatch.walk", "NPC-S7-DISPATCH-WALK.png", "walk", 1.0),
    ("npc.s7-worker.walk", "NPC-S7-WORKER-WALK.png", "walk", 1.0),
    ("npc.s7-archivist.walk", "NPC-S7-ARCHIVIST-WALK.png", "walk", 0.95),
    ("npc.s7-clerk.walk", "NPC-S7-CLERK-WALK.png", "walk", 1.0),
    # The states sheet stands one adult per cell; cell 1 (Qin waiting) is the upright fit.
    ("npc.s7-witness.states", "NPC-S7-WITNESS-STATES.png", 1, 1.0),
    ("npc.s7-forumsec.sheet", "NPC-S7-FORUMSEC.png", 0, 1.0),
    ("npc.s7-forumsec.walk", "NPC-S7-FORUMSEC-WALK.png", "walk", 1.0),
    ("npc.tomas-s7.handover", "NPC-TOMAS-S7-HANDOVER.png", 1, 1.0),
    ("npc.tomas-s7.escort-walk", "NPC-TOMAS-S7-ESCORT-WALK.png", "walk", 1.0),
]
# (manifest key, file, the sheet whose scale it takes).
MACHINES = [
    ("robot.wenshou.actions", "VEH-S7-ROBOT-ACTIONS.png", DRIVE),
    ("robot.wenshou.states", "VEH-S7-ROBOT-STATES.png", DRIVE),
    ("vehicle.s7-cbike.states", "VEH-S7-CBIKE-STATES.png", CBIKE),
    ("vehicle.s7-credbike.states", "VEH-S7-CREDBIKE.png", CBIKE),
    ("vehicle.s7-cart.loop", "VEH-S7-CART-LOOP.png", CBIKE),
    ("vehicle.s7-lift.states", "VEH-S7-LIFT.png", CBIKE),
    ("vehicle.s7-van.states", "VEH-S7-VAN.png", CBIKE),
]
PROPS = [
    ("prop.s7-consult", "PROP-S7-CONSULT.png"),
    ("prop.s7-freight", "PROP-S7-FREIGHT.png"),
    ("prop.s7-forum", "PROP-S7-FORUM.png"),
    ("prop.s7-archive", "PROP-S7-ARCHIVE.png"),
    ("prop.s7-city", "PROP-S7-CITY.png"),
    ("prop.s7-food", "PROP-S7-FOOD.png"),
]
BREAKS = [("breaka", "PROP-S7-BREAK-A.png"), ("breakb", "PROP-S7-BREAK-B.png")]
STATES = ["", "-damaged", "-broken"]
# The reference sheet (#009, 1536 x 1024, opaque light grey): the open baton and the closed one,
# upright. Laid flat (handle left) and drawn as long as the Stage 4 baton on the floor.
WEAPONS_SRC = "props/PROP-S7-WEAPONS.png"
BATON_BOXES = [(400, 80, 462, 575), (486, 336, 540, 575)]
BATON_LONG = [300, 150]
# The floor arms on the same sheet: (box, longest side in play px at 75 %, erase box or None).
FLOOR_ARMS = [
    ((985, 90, 1485, 335), 300, None),
    ((985, 355, 1485, 545), 300, (1150, 486, 1222, 545)),
    ((390, 665, 580, 905), 80, None),
]
SHELL = [
    ("npcs/NPC-S7-PORTRAITS.png", "portraits-s7-cast", 768, 88),
    ("npcs/NPC-S7-CIRCLE-PORTRAITS.png", "portraits-s7-circle", 768, 88),
]
# Place id -> environments/stage7 file stem (spec §2: twelve places).
PLACES = {
    "forward": "FORWARD",
    "consult": "CONSULT",
    "suite": "SUITE",
    "corridor": "CORRIDOR",
    "dispatch": "DISPATCH",
    "gallery": "GALLERY",
    "bay": "BAY",
    "maint": "MAINT",
    "forum": "FORUM",
    "library": "LIBRARY",
    "archive": "ARCHIVE",
    "keyhall": "KEYHALL",
}
LAYERS = ["FAR", "MID", "FLOOR", "FG"]
prov = import_stage2.provenance


def upright_height(entry: dict, cell: int | str) -> int:
    cells = entry["sheet"]["cells"]
    if cell == "walk":
        hs = sorted(c["foot"] - c["y0"] for c in cells if c)
        return hs[len(hs) // 2]
    return height(entry, int(cell))


def import_people(base: Path, assets: dict) -> list[str]:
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


def import_machines(base: Path, assets: dict) -> list[str]:
    missing: list[str] = []
    for key, file, like in MACHINES:
        rel = f"vehicles/{file}"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_stage2.grid_sheet(defringe(base / rel), key.replace(".", "-"), 2, 2, False)
        e["sheet"]["scale"] = assets[like]["sheet"].get("scale", 1)
        print(f"{key}: scale {e['sheet']['scale']} ({like})")
        assets[key] = prov(e, rel, tool="Google Flow", edits="light outer ring dropped by Claude; 75 %")
    return missing


def _parts(cell: Image.Image, n: int = 3) -> list[Image.Image]:
    """The `n` objects of one cell, left to right. Each cut is the emptiest column within 60 px
    of the even split of the drawn span (an empty run when there is one, nearest the even split
    on a tie), so chips beside an object stay with it and touching states still part."""
    a = np.asarray(cell.getchannel("A")) > 0
    counts = a.sum(axis=0)
    cols = np.flatnonzero(counts)
    if len(cols) == 0:
        return []
    lo, hi = int(cols[0]), int(cols[-1]) + 1
    edges = [lo]
    for k in range(1, n):
        want = lo + (hi - lo) * k // n
        window = range(max(lo + 1, want - 60), min(hi - 1, want + 60))
        edges.append(min(window, key=lambda x: (int(counts[x]), abs(x - want))))
    edges.append(hi)
    out = []
    for x0, x1 in zip(edges, edges[1:]):
        p = cell.crop((x0, 0, x1, cell.height))
        out.append(p.crop(p.getbbox()))
    return out


def import_props(base: Path, assets: dict, tmp: Path) -> list[str]:
    missing: list[str] = []
    for key, file in PROPS:
        rel = f"props/{file}"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_stage2.grid_sheet(defringe(base / rel), key.replace(".", "-"), 3, 2, False)
        assets[key] = prov(e, rel, tool="Google Flow", edits="light outer ring dropped by Claude; 75 %")
        print(key)
    for name, file in BREAKS:
        rel = f"props/{file}"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        img = Image.open(defringe(base / rel)).convert("RGBA")
        side = img.width // 3
        sheets: list[list[Image.Image | None]] = [[None] * 6 for _ in STATES]
        for i in range(6):
            cell = img.crop(((i % 3) * side, (i // 3) * side, (i % 3 + 1) * side, (i // 3 + 1) * side))
            parts = _parts(cell, 1 if i == 5 else 3)
            if i == 5:
                sheets[0][5] = parts[0] if parts else None
                continue
            if len(parts) != 3:
                raise SystemExit(f"{rel} cell {i}: {len(parts)} objects, expected Intact, Damaged, Broken")
            for s in range(3):
                sheets[s][i] = parts[s]
        for s, suffix in enumerate(STATES):
            out = tmp / f"prop-s7-{name}{suffix}.png"
            # Seated at full size (no shrink: each object is narrower than a cell), feet on 471.
            seat3x2(sheets[s], out, ground=470)
            key = f"prop.s7-{name}{suffix}"
            e = import_stage2.grid_sheet(out, key.replace(".", "-"), 3, 2, False)
            assets[key] = prov(
                e, rel, tool="Google Flow", edits=f"state {s} of each cell cut out by Claude; light outer ring dropped; 75 %"
            )
            print(key)
    missing += import_weapons(base, assets, tmp)
    return missing


def clear_holes(img: Image.Image, light: int = 205, chroma: int = 18, least: int = 30) -> Image.Image:
    """Makes the enclosed light openings of a keyed picture transparent (the automatic's folding
    stock and trigger guard: the border flood fill cannot reach them; Guo 2026-12-28 saw a white
    fill in the stock on the floor). Only light, colourless patches of `least` px or more go."""
    from scipy import ndimage

    a = np.array(img.convert("RGBA"))
    rgb = a[:, :, :3].astype(int)
    mask = (rgb.min(axis=2) >= light) & (rgb.max(axis=2) - rgb.min(axis=2) <= chroma) & (a[:, :, 3] > 0)
    labels, n = ndimage.label(mask)
    sizes = ndimage.sum(mask, labels, range(1, n + 1))
    for i, size in enumerate(sizes, start=1):
        if size >= least:
            a[labels == i, 3] = 0
    return Image.fromarray(a)


def import_weapons(base: Path, assets: dict, tmp: Path) -> list[str]:
    """`prop.s7-weapons`: the Control Baton open (0) and closed (1), laid flat; M39d playtest
    (Guo 2026-12-28: a dropped Short Automatic was invisible): the compact automatic loaded (2)
    and empty with its magazine out (3; the falling magazine erased) and the concussion device
    (4), all keyed from the same PROP-S7-WEAPONS sheet."""
    if not (base / WEAPONS_SRC).exists():
        return [WEAPONS_SRC]
    parts: list[Image.Image | None] = []
    for box, long in zip(BATON_BOXES, BATON_LONG):
        p = keyed(base / WEAPONS_SRC, box).rotate(90, expand=True, resample=Image.Resampling.BICUBIC)
        k = long / import_art.SCALE / p.width
        parts.append(p.resize((round(p.width * k), max(1, round(p.height * k))), Image.Resampling.LANCZOS))
    for box, long, erase in FLOOR_ARMS:
        p = clear_holes(keyed(base / WEAPONS_SRC, box))
        if erase:
            ImageDraw.Draw(p).rectangle(
                (erase[0] - box[0], erase[1] - box[1], erase[2] - box[0], erase[3] - box[1]), fill=(0, 0, 0, 0)
            )
            p = p.crop(p.getbbox())
        k = long / import_art.SCALE / max(p.width, p.height)
        parts.append(p.resize((round(p.width * k), max(1, round(p.height * k))), Image.Resampling.LANCZOS))
    out = tmp / "PROP-S7-WEAPONS.png"
    seat3x2(parts + [None] * (6 - len(parts)), out)
    e = import_stage2.grid_sheet(out, "prop-s7-weapons", 3, 2, False)
    assets["prop.s7-weapons"] = prov(
        e,
        WEAPONS_SRC,
        tool="Google Flow",
        edits="the open and closed baton laid flat, the automatic (loaded, empty) and the concussion device keyed out by Claude; 75 %",
    )
    print("prop.s7-weapons")
    return []


def import_backdrops(base: Path, assets: dict) -> list[str]:
    missing: list[str] = []
    folder = "environments/stage7"
    for place, stem in PLACES.items():
        for layer in LAYERS:
            p = base / folder / f"ENV-S7-{stem}-{layer}.png"
            if not p.exists():
                missing.append(p.name)
                continue
            entry = import_art.convert_layer(p, f"bg-s7-{place}-{layer.lower()}", False)
            assets[f"bg.stage7.{place}.{layer.lower()}"] = prov(entry, f"{folder}/{p.name}", tool="Google Flow")
        print(f"bg.stage7.{place}")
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
    """Checklist item 28: the props and the machines get their light cut-out rim recoloured
    (defringe_env, lesson AS1), then the check runs on them."""
    tool = str(ROOT / "tools/art/defringe_env.py")
    clean = [k.replace(".", "-") for k, _ in PROPS] + [k.replace(".", "-") for k, _, _ in MACHINES]
    clean += [f"prop-s7-{n}{s}" for n, _ in BREAKS for s in STATES] + ["prop-s7-weapons"]
    subprocess.run([sys.executable, tool, *[f"{n}.webp" for n in clean]], cwd=ROOT, check=True)
    subprocess.run([sys.executable, tool, "--check", *[f"{n}.webp" for n in clean]], cwd=ROOT, check=False)


def lineup(assets: dict, out: Path) -> None:
    def row(label_keys: list[tuple[str, str, int]]) -> list[tuple[str, Image.Image]]:
        r = [("Mountain", drawn(assets, IDLE))]
        r += [(n, drawn(assets, k, c)) for n, k, c in label_keys if k in assets and assets[k]["sheet"]["cells"][c]]
        return r

    people = [(k.split(".")[1].replace("s7-", ""), k, 0) for k, *_ in PEOPLE[:7]]
    states = [(f"witness {c}", "npc.s7-witness.states", c) for c in range(6)]
    kong = [("kong 0", "npc.s7-forumsec.sheet", 0), ("kong walk", "npc.s7-forumsec.walk", 0)]
    tomas = [(f"tomas {c}", "npc.tomas-s7.handover", c) for c in (0, 2, 3)] + [("tomas walk", "npc.tomas-s7.escort-walk", 0)]
    robot = [("drive", DRIVE, 0)] + [(f"act {c}", "robot.wenshou.actions", c) for c in range(4)]
    robot += [(f"state {c}", "robot.wenshou.states", c) for c in range(4)]
    rides = [(k.split(".")[1].replace("s7-", ""), k, 0) for k, _, like in MACHINES if like == CBIKE]
    breaks = [(f"{n}{s or '-intact'} {c}", f"prop.s7-{n}{s}", c) for n, _ in BREAKS for c in (0, 2) for s in STATES]
    props = [(f"{k.split('-')[-1]} {c}", k, c) for k, _ in PROPS[:5] for c in (0, 3)]
    food = [(f"food {c}", "prop.s7-food", c) for c in range(4)] + [("baton", "prop.s7-weapons", 0), ("baton closed", "prop.s7-weapons", 1)]
    rows = [row(people + kong), row(states + tomas), row(robot), row(rides), row(breaks[:9]), row(breaks[9:]), row(props), row(food)]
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
