#!/usr/bin/env python3
"""M40d: imports Stage 8 art batches B3 (the Compact force's sheets) and B6 (the escort vehicle,
the convoy van and the route-pressure barrier), and the backdrop layers of the three M40d places
(the Operations Yard, the transport route and the Transport Hub) for the M40 Lab rooms (M40d plan,
"Art"; lessons W2, AD1, AR4, AW5, AX5).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage8_m40d.py ../pictures/FightForPeace [--lineup=docs/art/m40d-lineup.png]

What it does (codex_prompts_stage8.md Part B, the approved "Use" files of APPROVED_VARIANTS.md;
the `_flow` originals are not used):
  * B3: every role's 3 x 2 sheets (`enemy.<kit>.sheet.<sheet>`) at its M40a idle's scale (W2: each
    sheet was drawn to its anchor's figure size, so none is refitted by height; the upright cells'
    ratio to the idle and each pose's head width are printed for the line-up check, lesson AX5).
  * B6: the escort vehicle (parked, active, disabled neutral cover, rear), the convoy van (three
    driving frames, stopped) and the barrier (rolling, parked aside, departure-lane gate closed,
    locked open), 2 x 2 grids drawn at in-game size against a 400 px adult (75 %).
  * The four layers of the Yard, the route and the Hub (`bg.stage8.<place>.<layer>`).

Every sheet goes through the defringe pass (lesson AW5) and is listed in stage8_targets.txt; the
vehicles then pass the edge check. Other manifest entries are kept. Requires Pillow and numpy.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import size_fixes  # noqa: E402
import import_art  # noqa: E402
import import_stage2  # noqa: E402
from import_medicineroad import MOUNTAIN_IDLE, drawn, height  # noqa: E402
from import_roadbetween_heroes import defringe as ring  # noqa: E402
from import_stage8 import head_width  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
TARGETS = ROOT / "tools/art/stage8_targets.txt"
IDLE = "hero.mountain.s3.sheet.idle"
prov = import_stage2.provenance
NOTE = "defringe pass (tools/art/defringe_env.py)"

# kit -> (folder, file prefix, 3 x 2 sheets).
ROLES: dict[str, tuple[str, str, list[str]]] = {
    "formguard": ("formguard", "ENM-FORMGUARD", ["ATTACK", "AIM", "CHANNEL", "HIT", "WALK", "FLEE"]),
    "batonint": ("batonint", "ENM-BATONINT", ["ATTACK", "COUNTER", "HIT", "WALK", "FLEE"]),
    "shieldctl": ("shieldctl", "ENM-SHIELDCTL", ["ATTACK", "FIELD", "HIT", "WALK", "FLEE"]),
    "sysjammer": ("sysjammer", "ENM-SYSJAM", ["ATTACK", "CHANNEL", "HIT", "WALK", "FLEE"]),
    "vectorlt": ("vectorlt", "ENM-VECTORLT", ["ATTACK", "COUNTER", "HIT", "WALK", "FLEE"]),
    "cmdanchor": ("cmdanchor", "ENM-CMDANCHOR", ["ATTACK", "LINK", "HIT", "WALK", "FLEE"]),
    "cmdstriker": ("cmdstriker", "ENM-CMDSTRIKER", ["ATTACK", "HIT", "WALK", "FLEE"]),
}
VEHICLES = [
    ("vehicle.s8-escort.states", "VEH-S8-ESCORT.png"),
    ("vehicle.s8-convoy.loop", "VEH-S8-CONVOY-LOOP.png"),
    ("vehicle.s8-barrier.states", "VEH-S8-BARRIER.png"),
]
PLACES = {"yard": "YARD", "route": "ROUTE", "hub": "HUB"}
LAYERS = ["FAR", "MID", "FLOOR", "FG"]


def name_of(key: str) -> str:
    return key.replace("enemy.", "").replace(".sheet.", "-").replace(".", "-")


def import_roles(base: Path, assets: dict) -> list[str]:
    missing: list[str] = []
    for kit, (folder, prefix, sheets) in ROLES.items():
        idle_key = f"enemy.{kit}.sheet.idle"
        scale = assets[idle_key]["sheet"].get("scale", 1)
        idle = height(assets[idle_key], 0) * scale
        for suffix in sheets:
            rel = f"enemies/{folder}/{prefix}-{suffix}.png"
            if not (base / rel).exists():
                missing.append(rel)
                continue
            key = f"enemy.{kit}.sheet.{suffix.lower()}"
            src = ring(base / rel)
            e = import_art.convert(src, name_of(key))
            e["sheet"]["scale"] = scale
            ratio = height(e, 0) * scale / idle
            note = "" if abs(ratio - 1) <= 0.03 else " (not upright: compare in the line-up)"
            print(f"{key}: cell 0 at the idle's scale {ratio:.3f} x idle{note}")
            edits = "refit by Claude; light outer ring dropped by Claude" if src != base / rel else "refit by Claude"
            assets[key] = prov(e, rel, tool="Google Flow", edits=edits)
    return missing


def import_vehicles(base: Path, assets: dict) -> list[str]:
    missing: list[str] = []
    for key, file in VEHICLES:
        rel = f"vehicles/{file}"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_stage2.grid_sheet(ring(base / rel), name_of(key), 2, 2, False)
        assets[key] = prov(e, rel, tool="Google Flow", edits="light outer ring dropped by Claude; 75 %")
        print(key)
    return missing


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


def ground_objects(assets: dict) -> None:
    """Guo 2026-12-29 ("the building, the bus are located in the sky"): every free-standing object
    of the new mid layers stands on the layer's ground line. Objects are runs of columns with
    alpha, split by gaps of at least 6 clear columns; each is moved down so its lowest opaque row
    meets the lowest row of the layer. Idempotent (a grounded layer stays as it is)."""
    import numpy as np

    for place in PLACES:
        key = f"bg.stage8.{place}.mid"
        path = ROOT / "apps/game/public" / assets[key]["url"]
        img = Image.open(path).convert("RGBA")
        a = np.array(img)
        alpha = a[:, :, 3] > 40
        cols = alpha.any(0)
        ground = int(np.where(alpha.any(1))[0].max())
        out = np.zeros_like(a)
        x = 0
        w = a.shape[1]
        while x < w:
            if not cols[x]:
                x += 1
                continue
            end = x
            gap = 0
            while end < w and gap < 6:
                gap = 0 if cols[end] else gap + 1
                end += 1
            end -= gap
            rows = np.where(alpha[:, x:end].any(1))[0]
            dy = ground - int(rows.max())
            out[dy:, x:end] = a[: a.shape[0] - dy, x:end] if dy > 0 else a[:, x:end]
            x = end
        Image.fromarray(out).save(path, "WEBP", quality=90, alpha_quality=85, method=6, exact=True)
        rows = np.where(out[:, :, 3].max(1) > 20)[0]
        assets[key]["layer"]["top"] = int(rows.min())
        prov_ = assets[key].setdefault("provenance", {})
        note = "objects moved down onto the ground line by Claude (ground_objects)"
        if note not in prov_.get("edits", ""):
            prov_["edits"] = f"{prov_['edits']}; {note}" if prov_.get("edits") else note
        print(f"{key}: objects grounded at row {ground}")


def sheet_names() -> list[str]:
    roles = [name_of(f"enemy.{k}.sheet.{s.lower()}") for k, (_, _, ss) in ROLES.items() for s in ss]
    return (
        roles
        + [name_of(k) for k, _ in VEHICLES]
        + [f"bg-s8-{p}-{l}" for p in PLACES for l in ("mid", "fg")]
    )


def defringe_all(keys: list[str]) -> None:
    names = sheet_names()
    have = [n for n in TARGETS.read_text(encoding="utf-8").split() if n] if TARGETS.exists() else []
    TARGETS.write_text("\n".join(sorted(set(have) | set(names))) + "\n", encoding="utf-8")
    tool = str(ROOT / "tools/art/defringe_env.py")
    subprocess.run([sys.executable, tool, *[f"{n}.webp" for n in names]], cwd=ROOT, check=True)
    clean = [name_of(k) for k, _ in VEHICLES]
    subprocess.run([sys.executable, tool, "--check", *[f"{n}.webp" for n in clean]], cwd=ROOT, check=False)
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    for key in keys:
        p = manifest["assets"].get(key, {}).get("provenance")
        if p is not None and "defringe" not in p.get("edits", ""):
            p["edits"] = f"{p['edits']}; {NOTE}" if p.get("edits") else NOTE
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")


def heads(assets: dict) -> None:
    for kit, (_, _, sheets) in ROLES.items():
        base = head_width(drawn(assets, f"enemy.{kit}.sheet.idle", 0)) or 1
        for s in sheets:
            key = f"enemy.{kit}.sheet.{s.lower()}"
            if key not in assets:
                continue
            cells = assets[key]["sheet"]["cells"]
            ws = [head_width(drawn(assets, key, i)) if c else 0 for i, c in enumerate(cells)]
            flags = [f"{i}:{w}{' !' if w and abs(w / base - 1) > 0.08 else ''}" for i, w in enumerate(ws)]
            print(f"  head {key} (idle {base}): {' '.join(flags)}")


def lineup(assets: dict, out: Path) -> None:
    rows: list[list[tuple[str, Image.Image]]] = []
    for kit, (_, _, sheets) in ROLES.items():
        row = [("mtn", drawn(assets, IDLE)), (kit, drawn(assets, f"enemy.{kit}.sheet.idle"))]
        for s in sheets:
            k = f"enemy.{kit}.sheet.{s.lower()}"
            if k in assets:
                row += [(f"{s.lower()} {c}", drawn(assets, k, c)) for c in (0, 3)]
        rows.append(row)
    veh = [("mtn", drawn(assets, IDLE))]
    for k, _ in VEHICLES:
        if k in assets:
            veh += [(f"{k.split('.')[1]} {c}", drawn(assets, k, c)) for c in range(4)]
    rows.append(veh[:7])
    rows.append([("mtn", drawn(assets, IDLE))] + veh[7:])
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
    d.text((6, 2), "red: 296 px (Mountain idle)", fill=(30, 30, 30))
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
    missing = import_roles(base, assets) + import_vehicles(base, assets) + import_backdrops(base, assets)
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    roles = [f"enemy.{k}.sheet.{s.lower()}" for k, (_, _, ss) in ROLES.items() for s in ss]
    layers = [f"bg.stage8.{p}.{l}" for p in PLACES for l in ("mid", "fg")]
    defringe_all(roles + [k for k, _ in VEHICLES] + layers)
    grounded = json.loads(MANIFEST.read_text(encoding="utf-8"))
    ground_objects(grounded["assets"])
    MANIFEST.write_text(json.dumps(grounded, indent=1) + "\n", encoding="utf-8")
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
