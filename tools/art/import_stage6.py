#!/usr/bin/env python3
"""M36a: imports the eleven approved Stage 6 Part A anchor sheets for the Phase A scale check
(lessons W2 and AD1; M36a plan, "Phase A scale check on the anchors"). M36a puts none of them
into play; M36b to M36d import the rest of each character's sheets with the scale fixed here.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage6.py ../pictures/FightForPeace [--lineup=docs/art/m36a-lineup.png]
    python3 tools/art/import_stage6.py ../pictures/FightForPeace --m36b [--lineup=docs/art/m36b-lineup.png]
    python3 tools/art/import_stage6.py ../pictures/FightForPeace --m36c [--lineup=docs/art/m36c-lineup.png]

What it does (codex_prompts_stage6.md Part A, the approved "Use" files of APPROVED_VARIANTS.md):
  * Hollis Brandt idle (`enemy.brandt.sheet.idle`, made in Google Flow: measured again, AD1),
    fitted from cell 0 to 1.04 x Mountain's idle (296 px drawn: 308 px; lean and very upright).
  * The six role idles and the courier (`enemy.<kit>.sheet.idle` for striker, retshield,
    hijacktech, gunner, recspec, breacher, courier) at 1.0 (296 px) from cell 0. The Retrieval
    Shield is measured without the shield: the fit is the figure's height, and the shield,
    held in front at chest height, is lower than the head.
  * Mountain's compact automatic (`hero.mountain.s3.sheet.auto`) at the scale of his Stage 3
    idle, so the check can hold it against his idle (must be 1.0 +/- 3 %).
  * The district cart (`vehicle.s6-cart.drive`, 2 x 2 at 75 %), fitted by its length to about
    1.6 adult heights (474 px), seat at the hip.
  * Tieniu (`robot.tieniu.drive`, the approved v2, 2 x 2 at 75 %), fitted by its length to about
    one adult height (296 px), so it stands knee-high (S6-12).

--lineup writes the cast line-up picture at draw scale (Mountain, Mountain with the automatic,
Brandt, the six roles, the courier, the cart, Tieniu; a 296 px guide line and a knee line).

M36b (`--m36b`, plan docs/superpowers/plans/2026-12-16-m36b-stage6-district-systems.md, "Phase A
scale check"): the district systems' art (batches B2, B5, B7, B8, B9):
  * the compact automatic and its armed walk for all eleven looks (`hero.<id>[.s3].sheet.auto`,
    `-walk`; the founders' Stage 3 outfit from HERO-<X>-AUTO, their base outfit from
    HERO-<X>-BASE-AUTO), each at its outfit idle's scale, refitted only when the drawn figure
    is more than 3 % off the idle (the braced aim, cell 1, and the walk's cell 0);
  * the district people (`npc.s6-tang`, `-yao` with `.walk`, `npc.s6-techa.walk`, `-techb`,
    `-civa`, `-civb`, `npc.s6-portraits`), standing cells fitted to 296 px;
  * the vehicles (`vehicle.s6-cart.states`, `vehicle.s6-extract.states`, `vehicle.s6-civic.drive`,
    `vehicle.s6-response.drive`; 2 x 2) at the cart drive loop's scale (one sheet sized them all,
    #005), and the bikes (`prop.s6-bikes`, 3 x 2);
  * the props (`prop.s6-bridge`, `-solar`, `-logistics`, `-cargo`, `-robotbay`, `-terminal`,
    `-breaka`, `-breakb`, `-food`, `-district`) and the effects (`prop.s6-vfx`, `prop.s6-robot-vfx`);
  * two sheets cut from them: `prop.s6-breakb-pairs` (the four intact/broken pairs of
    PROP-S6-BREAK-B, one state per cell: 0/1 pallet, 2/3 partition, 4/5 housing, 6/7 frame) and
    `prop.s6-throwables` (the safe throwables lifted out of their broken props: 0 barrier post,
    1 polymer panel, 2 restraint bar, 3 tool-case lid, 4 cart door), so a loose throwable is
    never drawn with the broken prop beside it.
--lineup with --m36b writes the M36b line-up instead (every look's idle beside its automatic,
the district people, the vehicles against the cart, the B8 props and the pickups at hand height).

M36c (`--m36c`, plan docs/superpowers/plans/2026-12-16-m36c-stage6-crew-team-and-robots.md,
"Phase A scale check"): the crew, the retrieval team, the courier and the robots (batches B4, B6):
  * every role's 3 x 2 sheets (`enemy.<kit>.sheet.<sheet>`) at its A3 idle's scale, each checked
    against the idle (the standing or first cell, 1.0 +/- 3 %; printed, and refitted only beyond);
  * the mounted 2 x 2 sheets (`enemy.striker.sheet.mount-ride`, `-screen`, `enemy.courier.sheet.
    mount-ride`, `-evade`) at 75 %, drawn like the other mounted sheets (the hero bike rider);
  * Tieniu's actions and states (`robot.tieniu.actions`, `.states`) at the drive loop's scale
    (STATES was fitted to the drive; ACTIONS is drawn 454 px long against 519, so x 1.14), and
    the three civilian robots' loops (`robot.crawler.loop`, `robot.lifter.loop`,
    `robot.carrier.loop`) and their stopped views (`robot.stopped`), fitted to shin, waist and
    knee height.
--lineup with --m36c writes the M36c line-up (each role's idle beside a cell of every sheet,
the courier and an escort against the hero bike rider, the loads in the Striker's hands,
Tieniu's views against his drive loop, the robots against the knee, hip and shin lines).

M36d (`--m36d`, plan docs/superpowers/plans/2026-12-16-m36d-stage6-brandt-and-the-reveal.md, "Phase A
scale check"): Hollis Brandt's batch B3 (#083-#097):
  * every 3 x 2 sheet (`enemy.brandt.sheet.<sheet>`: walk, walk-baton, shield-a, shield-b,
    shield-break, baton-a, recover, line, extract, guard, hit, custody, custody-walk) at his A3
    idle's scale (lesson AL3: never refitted by height), each upright cell's ratio to the idle
    printed (1.0 +/- 3 %; crouches, jumps and kneeling poses read lower or higher on purpose);
  * the boss portrait (#096) and the six expressions (#097) -> art/shell/portrait-brandt.webp and
    art/shell/expressions-brandt.webp (the subtitles, the boss bar and *Leverage Retained* LR01);
  * the broken shield lifted out of SHIELD-BREAK cell 3 (`prop.s6-brandt-shield`), so it lies where
    it fell for the rest of the fight.
--lineup with --m36d writes the M36d line-up (Brandt's idle beside a cell of every sheet, the shield
and baton beside the Retrieval Shield's panel and PROP-S6-WEAPONS, the escorted walk beside the
Council officer's walk).

Other manifest entries are kept. Record fixes in size_fixes.py (applied last). Requires Pillow.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import size_fixes  # noqa: E402
import import_art  # noqa: E402  (3 x 2 sheet conversion)
import import_stage2  # noqa: E402  (2 x 2 grids, provenance)
from import_medicineroad import B2_HEROES, MOUNTAIN_IDLE, drawn, fit, height, stand_height  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"

CART_LONG = round(1.6 * MOUNTAIN_IDLE)
TIENIU_LONG = MOUNTAIN_IDLE

# (manifest key, source path in the pictures repository, cell for the fit, target px drawn).
STANDING = [
    ("enemy.brandt.sheet.idle", "enemies/brandt/ENM-BRANDT-IDLE.png", 0, round(1.04 * MOUNTAIN_IDLE)),
    ("enemy.striker.sheet.idle", "enemies/striker/ENM-STRIKER-IDLE.png", 0, MOUNTAIN_IDLE),
    ("enemy.retshield.sheet.idle", "enemies/retshield/ENM-RETSHLD-IDLE.png", 0, MOUNTAIN_IDLE),
    ("enemy.hijacktech.sheet.idle", "enemies/hijacktech/ENM-HIJACK-IDLE.png", 0, MOUNTAIN_IDLE),
    ("enemy.gunner.sheet.idle", "enemies/gunner/ENM-GUNNER-IDLE.png", 0, MOUNTAIN_IDLE),
    ("enemy.recspec.sheet.idle", "enemies/recspec/ENM-RECSPEC-IDLE.png", 0, MOUNTAIN_IDLE),
    ("enemy.breacher.sheet.idle", "enemies/breacher/ENM-BREACHER-IDLE.png", 0, MOUNTAIN_IDLE),
    ("enemy.courier.sheet.idle", "enemies/courier/ENM-COURIER-IDLE.png", 0, MOUNTAIN_IDLE),
]
FLOW = {"enemy.brandt.sheet.idle"}
AUTO = ("hero.mountain.s3.sheet.auto", "heroes/mountain/HERO-MTN-AUTO.png", "hero.mountain.s3.sheet.idle")
# (manifest key, source, output name, target length px).
VEHICLES = [
    ("vehicle.s6-cart.drive", "vehicles/VEH-S6-CART-DRIVE.png", "s6-cart-drive", CART_LONG),
    ("robot.tieniu.drive", "vehicles/VEH-S6-TIENIU-DRIVE_v2.png", "tieniu-drive", TIENIU_LONG),
]


def name_of(key: str) -> str:
    return key.replace("enemy.", "").replace(".sheet.", "-").replace(".", "-")


def import_anchors(base: Path, assets: dict) -> list[str]:
    prov = import_stage2.provenance
    missing: list[str] = []
    for key, rel, cell, target in STANDING:
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_art.convert(base / rel, name_of(key))
        e["sheet"]["scale"] = fit(e, cell, target)
        print(f"{key}: cell {cell} {height(e, cell)} px, scale {e['sheet']['scale']} (target {target} px)")
        tool = "Google Flow" if key in FLOW else "Codex image generation"
        assets[key] = prov(e, rel, tool=tool)
    key, rel, idle_key = AUTO
    if (base / rel).exists():
        e = import_art.convert(base / rel, "mountain-s3-auto")
        e["sheet"]["scale"] = assets[idle_key]["sheet"].get("scale", 1)
        assets[key] = prov(e, rel)
        idle = height(assets[idle_key], 0) * assets[idle_key]["sheet"].get("scale", 1)
        auto = height(e, 0) * e["sheet"]["scale"]
        print(f"{key}: cell 0 {auto:.0f} px drawn against idle {idle:.0f} px ({auto / idle:.3f} x)")
    else:
        missing.append(rel)
    for key, rel, name, long in VEHICLES:
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_stage2.grid_sheet(base / rel, name, 2, 2, False)
        cells = [c for c in e["sheet"]["cells"] if c]
        longest = max(c["x1"] - c["x0"] for c in cells)
        tallest = max(c["foot"] - c["y0"] for c in cells)
        e["sheet"]["scale"] = round(long / longest, 3)
        print(
            f"{key}: scale {e['sheet']['scale']} ({longest} px long -> {long} px; "
            f"{round(tallest * e['sheet']['scale'])} px tall)"
        )
        assets[key] = prov(e, rel, tool="Google Flow" if "_v2" in rel or "TIENIU" in rel else "Codex image generation", edits="75 %")
    return missing


# --- M36b ------------------------------------------------------------------------------------

S6_NPCS = {
    # key -> (file, the standing cell it is fitted from)
    "npc.s6-tang": ("NPC-S6-TANG", 0),
    "npc.s6-tang.walk": ("NPC-S6-TANG-WALK", 0),
    "npc.s6-yao": ("NPC-S6-YAO", 0),
    "npc.s6-yao.walk": ("NPC-S6-YAO-WALK", 0),
    "npc.s6-techa.walk": ("NPC-S6-TECHA-WALK", 0),
    "npc.s6-techb.walk": ("NPC-S6-TECHB-WALK", 0),
    "npc.s6-civa.walk": ("NPC-S6-CIVA-WALK", 0),
    "npc.s6-civb.walk": ("NPC-S6-CIVB-WALK", 0),
}
S6_VEHICLES = [
    ("vehicle.s6-cart.states", "vehicles/VEH-S6-CART-STATES.png"),
    ("vehicle.s6-extract.states", "vehicles/VEH-S6-EXTRACT-STATES.png"),
    ("vehicle.s6-civic.drive", "vehicles/VEH-S6-CIVIC-DRIVE.png"),
    ("vehicle.s6-response.drive", "vehicles/VEH-S6-RESPONSE-DRIVE.png"),
]
S6_PROPS = {
    "BRIDGE": "bridge",
    "SOLAR": "solar",
    "LOGISTICS": "logistics",
    "CARGO": "cargo",
    "ROBOTBAY": "robotbay",
    "TERMINAL": "terminal",
    "BREAK-A": "breaka",
    "BREAK-B": "breakb",
    "FOOD": "food",
    "DISTRICT": "district",
}
# (source, cell, which part: the throwable lifted out of a broken prop or the cart's door).
THROWABLES = [
    ("props/PROP-S6-BREAK-A.png", 1, "right"),  # the short striped barrier post
    ("props/PROP-S6-BREAK-A.png", 3, "lowright"),  # the flat polymer panel
    ("props/PROP-S6-BREAK-A.png", 5, "right"),  # the bent restraint bar
    ("props/PROP-S6-BREAK-B.png", 1, "lowleft"),  # the empty tool-case lid
    ("vehicles/VEH-S6-CART-STATES.png", 1, "low"),  # the removed half-door, lying flat
]
SRC_FOOT = 471


def parts(img: Image.Image) -> list[tuple[int, int, int, int, int, Image.Image]]:
    """Connected pieces of a transparent cell: (x0, y0, x1, y1, size, mask), found at quarter
    size; each mask (full size) covers only its own piece, so a crop never carries a sliver of
    a neighbour."""
    import numpy as np

    small = img.getchannel("A").resize((img.width // 4, img.height // 4), Image.Resampling.BOX)
    a = np.array(small) >= 40
    label = np.zeros(a.shape, np.int32)
    out = []
    h, w = a.shape
    n_label = 0
    for y in range(h):
        for x in range(w):
            if not a[y, x] or label[y, x]:
                continue
            n_label += 1
            stack = [(y, x)]
            label[y, x] = n_label
            box = [x, y, x, y]
            n = 0
            while stack:
                cy, cx = stack.pop()
                n += 1
                box = [min(box[0], cx), min(box[1], cy), max(box[2], cx), max(box[3], cy)]
                for ny in range(cy - 1, cy + 2):
                    for nx in range(cx - 1, cx + 2):
                        if 0 <= ny < h and 0 <= nx < w and a[ny, nx] and not label[ny, nx]:
                            label[ny, nx] = n_label
                            stack.append((ny, nx))
            if n >= 6:
                m = Image.fromarray(((label == n_label) * 255).astype(np.uint8)).resize(img.size, Image.Resampling.NEAREST)
                out.append((box[0] * 4, box[1] * 4, box[2] * 4 + 4, box[3] * 4 + 4, n, m))
    return out


def cell_of(src: Path, cell: int, cols: int, rows: int) -> Image.Image:
    img = Image.open(src).convert("RGBA")
    cw, ch = img.width // cols, img.height // rows
    return img.crop(((cell % cols) * cw, (cell // cols) * ch, (cell % cols + 1) * cw, (cell // cols + 1) * ch))


def pick(img: Image.Image, which: str) -> Image.Image:
    ps = parts(img)
    big = max(p[4] for p in ps)
    small = [p for p in ps if p[4] < big] or ps
    key = {
        "right": lambda p: -p[2],
        "lowright": lambda p: -(p[3] + p[2]),
        "lowleft": lambda p: -(p[3] - p[0]),
        "low": lambda p: -p[3],
    }[which]
    x0, y0, x1, y1, _, mask = sorted(small if which != "low" else ps, key=key)[0]
    piece = Image.new("RGBA", img.size, (0, 0, 0, 0))
    piece.paste(img, (0, 0), mask)
    return piece.crop((x0, y0, x1, y1))


def seat(cells: list[Image.Image | None], cols: int, rows: int, side: int = 512) -> Image.Image:
    """A cols x rows sheet of `side` px cells, each piece centred with its base on y=471."""
    out = Image.new("RGBA", (cols * side, rows * side), (0, 0, 0, 0))
    foot = round(SRC_FOOT * side / 512)
    for i, piece in enumerate(cells):
        if piece is None:
            continue
        k = min(1.0, (side - 24) / piece.width, (foot - 8) / piece.height)
        if k < 1:
            piece = piece.resize((round(piece.width * k), round(piece.height * k)), Image.Resampling.LANCZOS)
        x = (i % cols) * side + (side - piece.width) // 2
        y = (i // cols) * side + foot - piece.height
        out.alpha_composite(piece, (x, y))
    return out


def split_pair(img: Image.Image) -> tuple[Image.Image, Image.Image]:
    """The left and right items of a pair cell, cut at the empty column nearest the middle."""
    a = img.getchannel("A").point(lambda v: 255 if v >= 40 else 0)
    cols = [a.crop((x, 0, x + 1, a.height)).getbbox() is None for x in range(a.width)]
    mid = a.width // 2
    gap = min((x for x in range(a.width) if cols[x]), key=lambda x: abs(x - mid), default=mid)
    left, right = img.crop((0, 0, gap, img.height)), img.crop((gap, 0, img.width, img.height))
    return left.crop(left.getbbox()), right.crop(right.getbbox())


def import_m36b(base: Path, assets: dict) -> list[str]:
    prov = import_stage2.provenance
    missing: list[str] = []
    for hero, folder, prefix, founder in B2_HEROES:
        looks = (
            [("s3.sheet", "", f"hero.{hero}.s3.sheet.idle", "s3"), ("sheet", "-BASE", f"hero.{hero}.sheet.idle", "base")]
            if founder
            else [("sheet", "", f"hero.{hero}.sheet.idle", "")]
        )
        for twin, look, idle_key, outfit in looks:
            idle = stand_height(assets, idle_key)
            idle_scale = assets[idle_key]["sheet"].get("scale", 1)
            for key, suffix, cell in (("auto", "AUTO", 1), ("auto-walk", "AUTO-WALK", 0)):
                rel = f"heroes/{folder}/{prefix}{look}-{suffix}.png"
                if not (base / rel).exists():
                    missing.append(rel)
                    continue
                name = "-".join(x for x in (hero, outfit, key) if x)
                e = import_art.convert(base / rel, name)
                ratio = height(e, cell) * idle_scale / idle
                e["sheet"]["scale"] = idle_scale if abs(ratio - 1) <= 0.03 else fit(e, cell, idle)
                print(f"hero.{hero}.{twin}.{key}: cell {cell} at idle scale {ratio:.3f} x idle -> scale {e['sheet']['scale']}")
                assets[f"hero.{hero}.{twin}.{key}"] = prov(e, rel)
    for key, (stem, cell) in S6_NPCS.items():
        rel = f"npcs/{stem}.png"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_stage2.grid_sheet(base / rel, key.replace(".", "-"), 3, 2, False, clear=16)
        e["sheet"]["scale"] = fit(e, cell, MOUNTAIN_IDLE)
        assets[key] = prov(e, rel, edits="75 %")
    rel = "npcs/NPC-S6-PORTRAITS.png"
    if (base / rel).exists():
        assets["npc.s6-portraits"] = prov(import_stage2.grid_sheet(base / rel, "npc-s6-portraits", 3, 2, False), rel, edits="75 %")
    else:
        missing.append(rel)
    cart = assets[VEHICLES[0][0]]["sheet"].get("scale", 1)
    for key, rel in S6_VEHICLES:
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_stage2.grid_sheet(base / rel, key.replace(".", "-"), 2, 2, False)
        e["sheet"]["scale"] = cart
        cells = [c for c in e["sheet"]["cells"] if c]
        print(f"{key}: at the cart's scale {cart}: {round(max(c['x1'] - c['x0'] for c in cells) * cart)} px long")
        assets[key] = prov(e, rel, tool="Google Flow", edits="keyed and fitted by Claude; 75 %")
    rel = "vehicles/VEH-S6-BIKES.png"
    if (base / rel).exists():
        assets["prop.s6-bikes"] = prov(import_stage2.grid_sheet(base / rel, "prop-s6-bikes", 3, 2, False), rel, tool="Google Flow", edits="75 %")
    else:
        missing.append(rel)
    for stem, short in S6_PROPS.items():
        rel = f"props/PROP-S6-{stem}.png"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        key = f"prop.s6-{short}"
        assets[key] = prov(import_stage2.grid_sheet(base / rel, key.replace(".", "-"), 3, 2, False), rel, tool="Google Flow", edits="75 %")
    for key, rel in (("prop.s6-vfx", "vfx/VFX-S6-SHEET.png"), ("prop.s6-robot-vfx", "vfx/VFX-S6-ROBOT.png")):
        if not (base / rel).exists():
            missing.append(rel)
            continue
        assets[key] = prov(import_stage2.grid_sheet(base / rel, key.replace(".", "-"), 3, 2, False), rel, tool="Google Flow", edits="75 %")
    tmp = ROOT / "node_modules/.cache/s6-art"
    tmp.mkdir(parents=True, exist_ok=True)
    rel = "props/PROP-S6-BREAK-B.png"
    if (base / rel).exists():
        pieces: list[Image.Image | None] = []
        for c in (2, 3, 4, 5):
            pieces.extend(split_pair(cell_of(base / rel, c, 3, 2)))
        seat(pieces, 4, 2).save(tmp / "breakb-pairs.png")
        assets["prop.s6-breakb-pairs"] = prov(
            import_stage2.grid_sheet(tmp / "breakb-pairs.png", "prop-s6-breakb-pairs", 4, 2, False),
            rel,
            tool="Google Flow",
            edits="each intact/broken pair split into its own cell by Claude; 75 %",
        )
    if all((base / r).exists() for r, _, _ in THROWABLES):
        pieces = [pick(cell_of(base / r, c, 2 if r.startswith("vehicles") else 3, 2), w) for r, c, w in THROWABLES]
        seat(pieces + [None], 3, 2).save(tmp / "throwables.png")
        assets["prop.s6-throwables"] = prov(
            import_stage2.grid_sheet(tmp / "throwables.png", "prop-s6-throwables", 3, 2, False),
            "props/PROP-S6-BREAK-A.png, PROP-S6-BREAK-B.png, vehicles/VEH-S6-CART-STATES.png",
            tool="Google Flow",
            edits="the throwables lifted out of their broken props by Claude; 75 %",
        )
    return missing


def lineup_m36b(assets: dict, out: Path) -> None:
    looks: list[tuple[str, str]] = []
    for hero, _, _, founder in B2_HEROES:
        for twin in (["s3.sheet", "sheet"] if founder else ["sheet"]):
            looks.append((hero.replace("young-sheng-guo", "sheng").replace("liang-zhen", "liang") + (" S3" if twin.startswith("s3") else ""), f"hero.{hero}.{twin}"))
    figs: list[tuple[str, Image.Image]] = []
    for name, k in looks:
        figs.append((name, drawn(assets, f"{k}.idle")))
        figs.append(("auto", drawn(assets, f"{k}.auto", 1)))
        figs.append(("walk", drawn(assets, f"{k}.auto-walk")))
    people = [(k.replace("npc.s6-", ""), drawn(assets, k)) for k in S6_NPCS]
    cars = [(k.split(".")[1].replace("s6-", ""), drawn(assets, k)) for k in ("vehicle.s6-cart.states", "vehicle.s6-civic.drive", "vehicle.s6-response.drive", "vehicle.s6-extract.states")]
    rows = [figs[: len(figs) // 2], figs[len(figs) // 2 :], people + cars]
    pad = 18
    width = max(sum(f.width for _, f in r) + pad * (len(r) + 1) for r in rows)
    heights = [max(f.height for _, f in r) + 70 for r in rows]
    img = Image.new("RGB", (width, sum(heights) + 20), (236, 232, 222))
    d = ImageDraw.Draw(img)
    top = 10
    for r, h in zip(rows, heights):
        floor_y = top + h - 40
        d.line([(0, floor_y), (width, floor_y)], fill=(90, 90, 90), width=2)
        d.line([(0, floor_y - MOUNTAIN_IDLE), (width, floor_y - MOUNTAIN_IDLE)], fill=(200, 80, 60), width=1)
        x = pad
        for n, f in r:
            img.paste(f, (x, floor_y - f.height), f)
            d.text((x, floor_y + 6), f"{n} {f.height}", fill=(30, 30, 30))
            x += f.width + pad
        top += h
    img.save(out)
    print(f"line-up: {out} ({img.width}x{img.height})")


# M36c: kit -> (folder, file prefix, 3 x 2 sheets at the idle's scale, mounted 2 x 2 sheets).
ROLES: dict[str, tuple[str, str, list[str], list[str]]] = {
    "striker": ("striker", "ENM-STRIKER", ["ATTACK", "HIT", "WALK", "FLEE", "CARRY", "CARRY-WALK"], ["RIDE", "SCREEN"]),
    "retshield": ("retshield", "ENM-RETSHLD", ["ATTACK", "GUARD", "HIT", "WALK", "FLEE"], []),
    "hijacktech": ("hijacktech", "ENM-HIJACK", ["ATTACK", "CHANNEL", "HIT", "WALK", "FLEE"], []),
    "gunner": ("gunner", "ENM-GUNNER", ["ATTACK", "AUTO", "MELEE", "HIT", "WALK", "FLEE"], []),
    "recspec": ("recspec", "ENM-RECSPEC", ["ATTACK", "RECOVER", "HIT", "WALK", "FLEE"], []),
    "breacher": ("breacher", "ENM-BREACHER", ["ATTACK", "CHANNEL", "HIT", "WALK", "FLEE"], []),
    "courier": ("courier", "ENM-COURIER", ["ATTACK", "HIT", "WALK"], ["RIDE", "EVADE"]),
}
ROLE_MOUNT = {"RIDE": "mount-ride", "SCREEN": "mount-screen", "EVADE": "mount-evade"}
# The standing (or first upright) cell of each sheet the scale check reads.
CHECK_CELL = {"ATTACK": 0, "AUTO": 0, "MELEE": 4, "GUARD": 0, "CHANNEL": 0, "RECOVER": 5, "HIT": 0, "WALK": 0, "FLEE": 0, "CARRY": 2, "CARRY-WALK": 0}
# Tieniu: (key, source, scale relative to the drive loop's).
TIENIU = [
    ("robot.tieniu.actions", "vehicles/VEH-S6-TIENIU-ACTIONS.png", 519 / 454),
    ("robot.tieniu.states", "vehicles/VEH-S6-TIENIU-STATES.png", 1.0),
]
# The civilian robots: (key, source, target drawn height px: shin, waist, knee).
ROBOTS = [
    ("robot.crawler.loop", "vehicles/VEH-S6-CRAWLER-LOOP.png", round(0.22 * MOUNTAIN_IDLE)),
    ("robot.lifter.loop", "vehicles/VEH-S6-LIFTER-LOOP.png", round(0.52 * MOUNTAIN_IDLE)),
    ("robot.carrier.loop", "vehicles/VEH-S6-CARRIER-LOOP.png", round(0.28 * MOUNTAIN_IDLE)),
]
STOPPED = ("robot.stopped", "vehicles/VEH-S6-ROBOTS-STOPPED.png")
STOPPED_LOOP = ["robot.crawler.loop", "robot.lifter.loop", "robot.carrier.loop", "robot.lifter.loop"]
# The surveillance load (PROP-S6-CARGO cell 4) drawn at the case in the Striker's hands
# (ENM-STRIKER-CARRY): the renderer's LOAD_SCALE.
LOAD_SCALE = 0.42


# Guo 2026-12-23: the approved courier sheets (#136, Codex) are drawn lighter than his idle (walk
# about 65 %, hit and custody about 20 %, attack about 8 %; mean RGB of the opaque pixels), so he
# turned light walking in, dark fighting and light again when beaten. Guo asked for him dark all
# the time: every courier sheet's colours are matched to the idle's at import (per channel, mean
# and spread of the opaque pixels); the drawings are unchanged. The bike sheets already read
# within 8 % and include the bike, so they are left as drawn.
TONE_MATCH = {f"enemy.courier.sheet.{s}": "enemy.courier.sheet.idle" for s in ("walk", "attack", "hit")}


def match_tone(path: Path, ref: Path) -> None:
    """Matches the opaque pixels' colours of the sheet at `path` to `ref` (in place)."""
    from PIL import ImageStat

    img = Image.open(path).convert("RGBA")
    base = Image.open(ref).convert("RGBA")
    a, b = ImageStat.Stat(img.convert("RGB"), img.split()[3]), ImageStat.Stat(base.convert("RGB"), base.split()[3])
    bands = []
    for i, band in enumerate(img.split()[:3]):
        k = b.stddev[i] / max(1e-6, a.stddev[i])
        off = b.mean[i] - a.mean[i] * k
        bands.append(band.point(lambda v, k=k, off=off: max(0, min(255, round(v * k + off)))))
    out = Image.merge("RGBA", (*bands, img.split()[3]))
    out.save(path, "WEBP", quality=import_art.WEBP_QUALITY, alpha_quality=90, method=6)


def import_m36c(base: Path, assets: dict) -> list[str]:
    prov = import_stage2.provenance
    missing: list[str] = []
    for kit, (folder, prefix, sheets, mounts) in ROLES.items():
        idle_key = f"enemy.{kit}.sheet.idle"
        idle = stand_height(assets, idle_key)
        scale = assets[idle_key]["sheet"].get("scale", 1)
        for suffix in sheets:
            rel = f"enemies/{folder}/{prefix}-{suffix}.png"
            if not (base / rel).exists():
                missing.append(rel)
                continue
            key = f"enemy.{kit}.sheet.{suffix.lower()}"
            e = import_art.convert(base / rel, name_of(key))
            cell = CHECK_CELL.get(suffix, 0)
            ratio = height(e, cell) * scale / idle
            # Every B4 sheet was drawn to its anchor's figure size (feet on y=471, 380-400 px), so
            # all share the idle's scale (W2); the ratio is printed for the line-up check. Only the
            # upright cells (walk, carry) must read 1.0 +/- 3 %; crouches and leans read lower.
            e["sheet"]["scale"] = scale
            if key in TONE_MATCH:
                match_tone(PUBLIC / "art" / f"{name_of(key)}.webp", PUBLIC / "art" / f"{name_of(TONE_MATCH[key])}.webp")
            note = "" if abs(ratio - 1) <= 0.03 else " (not upright: compare in the line-up)"
            print(f"{key}: cell {cell} at the idle's scale {ratio:.3f} x idle{note}")
            assets[key] = prov(e, rel, edits="colours matched to the idle sheet (Guo 2026-12-23)" if key in TONE_MATCH else None)
        for suffix in mounts:
            rel = f"enemies/{folder}/{prefix}-{suffix}.png"
            if not (base / rel).exists():
                missing.append(rel)
                continue
            key = f"enemy.{kit}.sheet.{ROLE_MOUNT[suffix]}"
            assets[key] = prov(import_stage2.grid_sheet(base / rel, name_of(key), 2, 2, False), rel, edits="75 %")

    drive = assets[VEHICLES[1][0]]["sheet"].get("scale", 1)
    for key, rel, k in TIENIU:
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_stage2.grid_sheet(base / rel, key.replace(".", "-"), 2, 2, False)
        e["sheet"]["scale"] = round(drive * k, 3)
        assets[key] = prov(e, rel, tool="Google Flow", edits="keyed and fitted by Claude; 75 %")
    for key, rel, target in ROBOTS:
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_stage2.grid_sheet(base / rel, key.replace(".", "-"), 2, 2, False)
        e["sheet"]["scale"] = fit(e, 0, target)
        print(f"{key}: fitted to {target} px tall -> scale {e['sheet']['scale']}")
        assets[key] = prov(e, rel, tool="Google Flow", edits="keyed and fitted by Claude; 75 %")
    key, rel = STOPPED
    if (base / rel).exists():
        e = import_stage2.grid_sheet(base / rel, key.replace(".", "-"), 2, 2, False)
        # Each stopped view was drawn at its own loop sheet's scale (crawler, lifter, carrier;
        # the arm at the lifter's): the renderer draws cell c at STOPPED_LOOP[c]'s scale.
        e["sheet"]["scale"] = 1
        assets[key] = prov(e, rel, tool="Google Flow", edits="keyed and fitted by Claude; 75 %")
    else:
        missing.append(rel)
    return missing


def lineup_m36c(assets: dict, out: Path) -> None:
    rows: list[list[tuple[str, Image.Image]]] = []
    for kit, (_, _, sheets, _) in ROLES.items():
        row = [(kit, drawn(assets, f"enemy.{kit}.sheet.idle"))]
        for suffix in sheets:
            k = f"enemy.{kit}.sheet.{suffix.lower()}"
            if k in assets:
                row.append((suffix.lower(), drawn(assets, k, CHECK_CELL.get(suffix, 0))))
        rows.append(row)
    ride = [("mtn bike", drawn(assets, "hero.mountain.s3.sheet.mount-ride"))] if "hero.mountain.s3.sheet.mount-ride" in assets else []
    for k in ("enemy.courier.sheet.mount-ride", "enemy.courier.sheet.mount-evade", "enemy.striker.sheet.mount-ride", "enemy.striker.sheet.mount-screen"):
        if k in assets:
            ride.append((k.split(".")[1] + " " + k.split(".")[-1].replace("mount-", ""), drawn(assets, k)))
    if "prop.s6-cargo" in assets and "enemy.striker.sheet.carry" in assets:
        ride.append(("carry", drawn(assets, "enemy.striker.sheet.carry", 2)))
        load = drawn(assets, "prop.s6-cargo", 4)
        ride.append(("load", load.resize((round(load.width * LOAD_SCALE), round(load.height * LOAD_SCALE)), Image.Resampling.LANCZOS)))
    rows.append(ride)
    bots = [("tieniu drive", drawn(assets, VEHICLES[1][0]))]
    for k, _, _ in TIENIU:
        for c in range(4):
            if k in assets:
                bots.append((f"{k.split('.')[-1]} {c + 1}", drawn(assets, k, c)))
    rows.append(bots)
    robots = [(k.split(".")[1], drawn(assets, k)) for k, _, _ in ROBOTS if k in assets]
    for c in range(4):
        if STOPPED[0] not in assets or STOPPED_LOOP[c] not in assets:
            continue
        f = drawn(assets, STOPPED[0], c)
        k = assets[STOPPED_LOOP[c]]["sheet"]["scale"]
        robots.append((f"stopped {c + 1}", f.resize((max(1, round(f.width * k)), max(1, round(f.height * k))), Image.Resampling.LANCZOS)))
    rows.append([("mountain", drawn(assets, "hero.mountain.s3.sheet.idle"))] + robots)
    pad = 18
    width = max(sum(f.width for _, f in r) + pad * (len(r) + 1) for r in rows)
    heights = [max(f.height for _, f in r) + 70 for r in rows]
    img = Image.new("RGB", (width, sum(heights) + 20), (236, 232, 222))
    d = ImageDraw.Draw(img)
    top = 10
    for r, h in zip(rows, heights):
        floor_y = top + h - 40
        d.line([(0, floor_y), (width, floor_y)], fill=(90, 90, 90), width=2)
        for frac, col in ((1.0, (200, 80, 60)), (0.52, (80, 120, 200)), (0.28, (80, 160, 120)), (0.22, (160, 120, 200))):
            y = floor_y - round(MOUNTAIN_IDLE * frac)
            d.line([(0, y), (width, y)], fill=col, width=1)
        x = pad
        for n, f in r:
            img.paste(f, (x, floor_y - f.height), f)
            d.text((x, floor_y + 6), f"{n} {f.height}", fill=(30, 30, 30))
            x += f.width + pad
        top += h
    d.text((6, 2), "lines: 296 px idle (red), waist 0.52 (blue), knee 0.28 (green), shin 0.22 (violet)", fill=(30, 30, 30))
    img.save(out)
    print(f"line-up: {out} ({img.width}x{img.height})")


# --- M36d ------------------------------------------------------------------------------------

BRANDT_SHEETS = ["WALK", "WALK-BATON", "SHIELD-A", "SHIELD-B", "SHIELD-BREAK", "BATON-A", "RECOVER", "LINE", "EXTRACT", "GUARD", "HIT", "CUSTODY", "CUSTODY-WALK"]
# The upright cell of each Brandt sheet the scale check reads (walks, the first stance cells).
BRANDT_CHECK = {"WALK": 0, "WALK-BATON": 0, "SHIELD-A": 5, "SHIELD-B": 5, "SHIELD-BREAK": 5, "BATON-A": 5, "RECOVER": 1, "LINE": 0, "EXTRACT": 5, "GUARD": 1, "HIT": 0, "CUSTODY": 5, "CUSTODY-WALK": 0}
BRANDT_SHELL = [
    ("enemies/brandt/ENM-BRANDT-PORTRAIT.png", "portrait-brandt", 384, 88),
    ("enemies/brandt/ENM-BRANDT-EXPRESSIONS.png", "expressions-brandt", 768, 88),
]
PUBLIC = ROOT / "apps/game/public"


def import_m36d(base: Path, assets: dict) -> list[str]:
    prov = import_stage2.provenance
    missing: list[str] = []
    idle_key = "enemy.brandt.sheet.idle"
    idle = stand_height(assets, idle_key)
    scale = assets[idle_key]["sheet"].get("scale", 1)
    for suffix in BRANDT_SHEETS:
        rel = f"enemies/brandt/ENM-BRANDT-{suffix}.png"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        key = f"enemy.brandt.sheet.{suffix.lower()}"
        e = import_art.convert(base / rel, name_of(key))
        cell = BRANDT_CHECK.get(suffix, 0)
        ratio = height(e, cell) * scale / idle
        e["sheet"]["scale"] = scale
        note = "" if abs(ratio - 1) <= 0.03 else " (not upright: compare in the line-up)"
        print(f"{key}: cell {cell} at the idle's scale {ratio:.3f} x idle{note}")
        tool = "Google Flow" if suffix == "RECOVER" else "Codex image generation"
        assets[key] = prov(e, rel, tool=tool, **({"edits": "fitted by Claude (x1.242)"} if suffix == "RECOVER" else {}))
    for rel, name, width, q in BRANDT_SHELL:
        if not (base / rel).exists():
            missing.append(rel)
            continue
        img = Image.open(base / rel).convert("RGBA")
        h = round(img.height * width / img.width)
        out = PUBLIC / "art/shell" / f"{name}.webp"
        img.resize((width, h), Image.Resampling.LANCZOS).save(out, "WEBP", quality=q, method=6)
        print(f"shell.{name}: {width}x{h}")
    # The broken shield as it lies (SHIELD-BREAK cell 3: the piece apart from the figure), seated in
    # a 3 x 2 sheet like the M36b throwables, drawn at Brandt's own scale.
    rel = "enemies/brandt/ENM-BRANDT-SHIELD-BREAK.png"
    if (base / rel).exists():
        tmp = ROOT / "node_modules/.cache/s6-art"
        tmp.mkdir(parents=True, exist_ok=True)
        shield = pick(cell_of(base / rel, 2, 3, 2), "lowright")
        seat([shield, None, None, None, None, None], 3, 2).save(tmp / "brandt-shield.png")
        e = import_stage2.grid_sheet(tmp / "brandt-shield.png", "prop-s6-brandt-shield", 3, 2, False)
        e["sheet"]["scale"] = scale
        assets["prop.s6-brandt-shield"] = prov(e, rel, edits="the fallen shield lifted out of cell 3 by Claude; 75 %")
        print(f"prop.s6-brandt-shield: {shield.width}x{shield.height} source px at x{scale}")
    return missing


def lineup_m36d(assets: dict, out: Path) -> None:
    rows: list[list[tuple[str, Image.Image]]] = []
    row = [("mountain", drawn(assets, "hero.mountain.s3.sheet.idle")), ("brandt idle", drawn(assets, "enemy.brandt.sheet.idle"))]
    for suffix in BRANDT_SHEETS[:7]:
        k = f"enemy.brandt.sheet.{suffix.lower()}"
        if k in assets:
            row.append((suffix.lower(), drawn(assets, k, BRANDT_CHECK.get(suffix, 0))))
    rows.append(row)
    row = [("brandt idle", drawn(assets, "enemy.brandt.sheet.idle"))]
    for suffix in BRANDT_SHEETS[7:]:
        k = f"enemy.brandt.sheet.{suffix.lower()}"
        if k in assets:
            row.append((suffix.lower(), drawn(assets, k, BRANDT_CHECK.get(suffix, 0))))
    rows.append(row)
    gear = [("brandt shield-a 1", drawn(assets, "enemy.brandt.sheet.shield-a", 0))]
    if "enemy.retshield.sheet.attack" in assets:
        gear.append(("retshield push", drawn(assets, "enemy.retshield.sheet.attack", 0)))
    if "enemy.brandt.sheet.recover" in assets:
        gear.append(("recover aim", drawn(assets, "enemy.brandt.sheet.recover", 1)))
        gear.append(("recover grenade", drawn(assets, "enemy.brandt.sheet.recover", 4)))
    if "hero.mountain.s3.sheet.auto" in assets:
        gear.append(("mtn automatic", drawn(assets, "hero.mountain.s3.sheet.auto", 1)))
    if "prop.s6-brandt-shield" in assets:
        gear.append(("fallen shield", drawn(assets, "prop.s6-brandt-shield", 0)))
    rows.append(gear)
    walk = [("custody-walk", drawn(assets, "enemy.brandt.sheet.custody-walk", 0))]
    if "npc.rw-officer.walk" in assets:
        walk.append(("officer walk", drawn(assets, "npc.rw-officer.walk", 0)))
    for k in ("enemy.rw-officer.sheet.walk", "npc.mr-denghao"):
        if k in assets:
            walk.append((k.split(".")[1], drawn(assets, k, 0)))
    rows.append(walk)
    pad = 18
    width = max(sum(f.width for _, f in r) + pad * (len(r) + 1) for r in rows)
    heights = [max(f.height for _, f in r) + 70 for r in rows]
    img = Image.new("RGB", (width, sum(heights) + 20), (236, 232, 222))
    d = ImageDraw.Draw(img)
    top = 10
    brandt = round(stand_height(assets, "enemy.brandt.sheet.idle"))
    for r, h in zip(rows, heights):
        floor_y = top + h - 40
        d.line([(0, floor_y), (width, floor_y)], fill=(90, 90, 90), width=2)
        d.line([(0, floor_y - MOUNTAIN_IDLE), (width, floor_y - MOUNTAIN_IDLE)], fill=(200, 80, 60), width=1)
        d.line([(0, floor_y - brandt), (width, floor_y - brandt)], fill=(80, 120, 200), width=1)
        x = pad
        for n, f in r:
            img.paste(f, (x, floor_y - f.height), f)
            d.text((x, floor_y + 6), f"{n} {f.height}", fill=(30, 30, 30))
            x += f.width + pad
        top += h
    d.text((6, 2), f"lines: 296 px Mountain idle (red), {brandt} px Brandt idle (blue)", fill=(30, 30, 30))
    img.save(out)
    print(f"line-up: {out} ({img.width}x{img.height})")


def lineup(assets: dict, out: Path) -> None:
    cast: list[tuple[str, str]] = [
        ("Mountain", "hero.mountain.s3.sheet.idle"),
        ("Mtn automatic", "hero.mountain.s3.sheet.auto"),
        ("Brandt", "enemy.brandt.sheet.idle"),
        ("Striker", "enemy.striker.sheet.idle"),
        ("Ret. Shield", "enemy.retshield.sheet.idle"),
        ("Hijack Tech", "enemy.hijacktech.sheet.idle"),
        ("Gunner", "enemy.gunner.sheet.idle"),
        ("Rec. Specialist", "enemy.recspec.sheet.idle"),
        ("Breacher", "enemy.breacher.sheet.idle"),
        ("Courier", "enemy.courier.sheet.idle"),
    ]
    figs = [(n, drawn(assets, k)) for n, k in cast]
    machines = [(n, drawn(assets, k)) for n, k in (("Cart", VEHICLES[0][0]), ("Tieniu", VEHICLES[1][0]))]
    pad = 24
    floor_y = 40 + max(f.height for _, f in figs + machines)
    w = sum(f.width for _, f in figs + machines) + pad * (len(figs) + len(machines) + 1)
    h = floor_y + 60
    img = Image.new("RGB", (w, h), (236, 232, 222))
    d = ImageDraw.Draw(img)
    d.line([(0, floor_y), (w, floor_y)], fill=(90, 90, 90), width=2)
    d.line([(0, floor_y - MOUNTAIN_IDLE), (w, floor_y - MOUNTAIN_IDLE)], fill=(200, 80, 60), width=1)
    d.text((6, floor_y - MOUNTAIN_IDLE - 14), "296 px (Mountain idle)", fill=(200, 80, 60))
    knee = round(MOUNTAIN_IDLE * 0.28)
    hip = round(MOUNTAIN_IDLE * 0.5)
    for y, label in ((knee, "knee"), (hip, "hip")):
        d.line([(0, floor_y - y), (w, floor_y - y)], fill=(80, 120, 200), width=1)
        d.text((6, floor_y - y - 14), label, fill=(80, 120, 200))
    x = pad
    for n, f in figs:
        img.paste(f, (x, floor_y - f.height), f)
        d.text((x, floor_y + 8), f"{n} {f.height}px", fill=(30, 30, 30))
        x += f.width + pad
    for n, f in machines:
        img.paste(f, (x, floor_y - f.height), f)
        d.text((x, floor_y + 8), f"{n} {f.width}px long, {f.height}px tall", fill=(30, 30, 30))
        x += f.width + pad
    img.save(out)
    print(f"line-up: {out} ({w}x{h})")


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    out = next((a.split("=", 1)[1] for a in sys.argv[1:] if a.startswith("--lineup=")), None)
    base = Path(args[0]).resolve()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    m36b = "--m36b" in sys.argv
    m36c = "--m36c" in sys.argv
    m36d = "--m36d" in sys.argv
    missing = import_m36d(base, assets) if m36d else import_m36c(base, assets) if m36c else import_m36b(base, assets) if m36b else import_anchors(base, assets)
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    if out:
        (lineup_m36d if m36d else lineup_m36c if m36c else lineup_m36b if m36b else lineup)(manifest["assets"], Path(out))
    if missing:
        print("missing:", ", ".join(missing))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
