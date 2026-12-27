#!/usr/bin/env python3
"""M38b: imports the three founders' playable sheets (Kael Rell, Soren Beck, Chen Yue): 101 each.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_roadbetween_heroes.py ../pictures/FightForPeace [--lineup=docs/art/m38b-lineup.png]

What it does (codex_prompts_road_between.md Batches B2 to B4 and
codex_prompts_road_between_heroes_everywhere.md; the approved "Use" files of
APPROVED_VARIANTS.md, The Road Between and heroes everywhere sections):
  * the core kit: movement, reactions, guard, exact counter, breaker, grab and back throw,
    team attack, withdraw-victory (`hero.<id>.sheet.<key>`) and one pose sheet per normal,
    Special and Ultimate (`hero.<id>.pose.<category>.<action>`, the file named like the
    action, except the two Ultimates whose files drop a word: CHOSEN-ROAD, CLEAR-ROAD);
  * what the Chronicle hands them (RB-5): Hiking Staff and its walk, cargo, cargo walk, road
    work and restraint;
  * every other weapon with its armed walk, the hook and rope rescues and the inspection
    sheet, swaps of Lin Lan's approved sheets cell for cell (lesson U1), under the shared
    sheet names so WEAPON_POSES and WEAPON_STANCE draw them (Lin's cell orders: HERO_STANCE
    and HERO_WEAPON_POSES in sprites.ts);
  * the seven horse and six motorbike sheets (2 x 2 grids at 75 %, no scale, like every other
    hero's mounted grids);
  * the hero-select render (`art/shell/select-<id>.webp`) and the expressions
    (`art/shell/expressions-wayfarer-<id>.webp`). The portraits came in M38a.

Every gameplay sheet keeps the idle scale fixed in M38a (lesson AL3: poses change height on
purpose). The file names are `art/wayfarer-<id>-<key>.webp` (lesson AQ1: `art/kael-*.webp`
are the Stage 4 enemy sheets). The importer prints the tallest grounded cell of each sheet
against the idle so the line-up check can find a sheet drawn at another size; confirmed fixes
go into size_fixes.py (applied last).

--lineup writes the cast line-up (each founder's idle, walk, a strike, the Ultimate, a weapon
stance, the cargo carry and the horse ride, beside Mountain's idle; a guide at each idle top).

Other manifest entries are kept. Requires Pillow.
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
import import_art  # noqa: E402  (3 x 2 sheet conversion)
import import_stage2  # noqa: E402  (2 x 2 mounted grids, provenance)
from import_medicineroad import MOUNTAIN_IDLE, drawn, height  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
SHELL = ROOT / "apps/game/public/art/shell"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"

# hero id -> (folder, file prefix).
FOUNDERS = {
    "kael": ("heroes/kael", "HERO-KAEL"),
    "soren": ("heroes/soren", "HERO-SOREN"),
    "chen-yue": ("heroes/chenyue", "HERO-CHEN"),
}

# Approved redos (APPROVED_VARIANTS.md): the "Use" file where it is not the first delivery.
APPROVED = {
    "HERO-KAEL-EXPRESSIONS": "HERO-KAEL-EXPRESSIONS_v2.png",
    "HERO-KAEL-CUDGEL": "HERO-KAEL-CUDGEL_v2.png",
    "HERO-KAEL-REVOLVER-WALK": "HERO-KAEL-REVOLVER-WALK_v2.png",
    "HERO-KAEL-STAFF-WALK": "HERO-KAEL-STAFF-WALK_v2.png",
    "HERO-KAEL-TIREIRON": "HERO-KAEL-TIREIRON_v2.png",
    "HERO-KAEL-UTILHOOK": "HERO-KAEL-UTILHOOK_v2.png",
    "HERO-SOREN-CARGO-WALK": "HERO-SOREN-CARGO-WALK_v2.png",
}

# sheet key -> file suffix: the shared sheets every hero has (Lin Lan's keys).
SHEETS = {
    "walk": "WALK",
    "run": "RUN",
    "jump": "JUMP",
    "dash": "DASH",
    "hurt": "HURT",
    "knockdown": "KNOCKDOWN",
    "guard": "GUARD",
    "exact-counter": "EXACT-COUNTER",
    "breaker-pickup": "BREAKER-PICKUP",
    "grab-throw": "GRAB-THROW",
    "back-throw": "BACK-THROW",
    "team-attack": "TEAM-ATTACK",
    "withdraw-victory": "WITHDRAW-VICTORY",
    "restrain": "RESTRAIN",
    "cargo": "CARGO",
    "cargo-walk": "CARGO-WALK",
    "work": "WORK",
    "inspect": "INSPECT",
    "hook-rescue": "HOOK-RESCUE",
    "rescue": "RESCUE",
    # Weapons and their armed walks (lesson A2, T2).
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
    "auto": "AUTO",
    "auto-walk": "AUTO-WALK",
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
    "hookstaff": "HOOKSTAFF",
    "hookstaff-walk": "HOOKSTAFF-WALK",
    "baton": "BATON",
    "baton-walk": "BATON-WALK",
    "tireiron": "TIREIRON",
    "tireiron-walk": "TIREIRON-WALK",
    "tripod": "TRIPOD",
    "tripod-walk": "TRIPOD-WALK",
    "prybar": "PRYBAR",
    "prybar-walk": "PRYBAR-WALK",
    "saber": "SABER",
    "saber-walk": "SABER-WALK",
    "vstaff": "GATESTAFF",
    "vstaff-walk": "GATESTAFF-WALK",
    "waxe": "WORKAXE",
    "waxe-walk": "WORKAXE-WALK",
    "whook": "WAGONHOOK",
    "whook-walk": "WAGONHOOK-WALK",
    "bucket": "BUCKET",
    "bucket-walk": "BUCKET-WALK",
}
HORSE = ["RIDE", "GALLOP", "ATTACK", "DEFENSE", "SPECIAL", "ULTIMATE", "STABILITY"]
MOTORBIKE = ["RIDE", "ATTACK", "DEFENSE", "SPECIAL", "ULTIMATE", "STABILITY"]
# Pose files named otherwise than their action id.
POSE_FILE = {"the-chosen-road": "CHOSEN-ROAD", "clear-road-ahead": "CLEAR-ROAD"}


# The upright cell of each sheet that has one (the weapon's ready stance, the carry, the
# finished restraint): measured against idle cell 0. Walk and run sheets use the median cell.
UPRIGHT = {
    "cargo": 1, "work": 5, "restrain": 5, "inspect": 4, "withdraw-victory": 5, "team-attack": 5,
    "guard": 0, "exact-counter": 0, "breaker-pickup": 0, "revolver": 3, "heavy": 0,
    **{k: 1 for k in ("hike", "staff-a", "staff-b", "handwheel", "lance-a", "auto", "axe", "hammer", "hookpole",
                      "cudgel", "utilhook", "hookstaff", "baton", "tireiron", "tripod", "prybar", "saber",
                      "vstaff", "waxe", "whook", "bucket")},
}
TOLERANCE = 0.03
# Guo 2026-12-27: a running figure leans and bends, so its median cell stands lower than the
# idle (Mountain 0.97 of his idle). A run drawn as tall as the idle reads larger than the hero.
RUN_MAX = 0.97
# Guo 2026-12-27 (M38b line-up): Chen Yue stood as tall as Mountain; she is drawn at 0.875 of
# his idle height (Guo: 85 to 90 %). Kael and Soren keep the M38a fit.
HEIGHT = {"chen-yue": 0.875}


# M38b follow-up (Guo 2026-12-27): every sheet made from a Google Flow white-background picture
# (all weapons with their walks, the hook and rope rescues, the inspection, horse and
# motorbike) keeps a one-pixel light ring where the white was cut away; in play it reads as a
# white border around the founder. The clean sheets' outer ring is the dark outline (darkest
# channel ~20 on average); the Flow sheets' is ~110-150. Those lose the outer ring, and the
# light, low-chroma pixels of the next ring.
FRINGE_LIMIT = 80


def _outer(op: np.ndarray) -> np.ndarray:
    inner = op.copy()
    inner[1:, :] &= op[:-1, :]
    inner[:-1, :] &= op[1:, :]
    inner[:, 1:] &= op[:, :-1]
    inner[:, :-1] &= op[:, 1:]
    return op & ~inner


def defringe(src: Path) -> Path:
    """`src`, or a temporary copy without the light ring when its outer ring is light."""
    img = Image.open(src).convert("RGBA")
    a = np.asarray(img).copy()
    op = a[..., 3] > 0
    if op.all():
        return src
    lo = a[..., :3].min(axis=2).astype(int)
    hi = a[..., :3].max(axis=2).astype(int)
    ring = _outer(op)
    if not ring.any() or lo[ring].mean() <= FRINGE_LIMIT:
        return src
    a[ring, 3] = 0
    op &= ~ring
    ring = _outer(op)
    a[ring & (lo > 170) & ((hi - lo) < 40), 3] = 0
    tmp = Path(tempfile.mkdtemp()) / src.name
    Image.fromarray(a, "RGBA").save(tmp)
    return tmp


def upright_ratio(entry: dict, key: str, idle_h: int) -> float | None:
    cells = entry["sheet"]["cells"]
    if key in ("walk", "run") or key.endswith("-walk"):
        hs = sorted(c["foot"] - c["y0"] for c in cells if c)
        return hs[len(hs) // 2] / idle_h
    if key in UPRIGHT and cells[UPRIGHT[key]]:
        c = cells[UPRIGHT[key]]
        return (c["foot"] - c["y0"]) / idle_h
    return None


def source(base: Path, folder: str, stem: str) -> Path | None:
    p = base / folder / APPROVED.get(stem, f"{stem}.png")
    return p if p.exists() else None


def tallest_grounded(entry: dict, ground_tol: int = 8) -> int:
    """The tallest cell whose feet stand on the sheet's ground line (jumps excluded)."""
    sheet = entry["sheet"]
    g = sheet["ground"]
    hs = [c["foot"] - c["y0"] for c in sheet["cells"] if c and abs(c["foot"] - g) <= ground_tol]
    return max(hs) if hs else 0


def import_hero(base: Path, assets: dict, hero: str) -> tuple[list[str], int]:
    folder, prefix = FOUNDERS[hero]
    prov = import_stage2.provenance
    idle = assets[f"hero.{hero}.sheet.idle"]
    if hero in HEIGHT:
        idle["sheet"]["scale"] = round(HEIGHT[hero] * MOUNTAIN_IDLE / height(idle, 0), 3)
        print(f"hero.{hero}.sheet.idle: {HEIGHT[hero]} x Mountain -> scale {idle['sheet']['scale']}")
    scale = idle["sheet"]["scale"]
    idle_h = height(idle, 0)
    missing: list[str] = []
    count = 0
    targets: list[tuple[str, str]] = [(f"hero.{hero}.sheet.{k}", s) for k, s in SHEETS.items()]
    for category, action in import_art.action_ids(hero):
        targets.append((f"hero.{hero}.pose.{category}.{action}", POSE_FILE.get(action, action.upper())))
    for key, suffix in targets:
        p = source(base, folder, f"{prefix}-{suffix}")
        if p is None:
            if ".sheet." in key:
                missing.append(f"{prefix}-{suffix}")
            continue  # follow-ups, counter, grabs and team attacks: drawn from shared sheets
        name = f"wayfarer-{hero}-{key.rsplit('.', 1)[1]}"
        e = import_art.convert(defringe(p), name)
        e["sheet"]["scale"] = scale
        # Lesson AL3: the idle's scale, refitted only when an upright cell is drawn larger than
        # the idle by more than 3 %. A shorter ready stance is a bent-knee pose (lance, hammer)
        # and keeps the scale; the line-up shows each.
        short = key.rsplit(".", 1)[1]
        r = upright_ratio(e, short, idle_h) if ".sheet." in key else None
        goal = RUN_MAX if short == "run" else 1.0
        if r is not None and r > goal + (0 if short == "run" else TOLERANCE):
            e["sheet"]["scale"] = round(scale * goal / r, 3)
            print(f"{key}: upright {r:.3f} x idle -> refit {e['sheet']['scale']}")
        assets[key] = prov(e, f"{folder}/{p.name}")
        count += 1
    for family, grids in (("horse", HORSE), ("mount", MOTORBIKE)):
        for m in grids:
            rel = f"{folder}/{prefix}-{family.upper()}-{m}.png"
            if not (base / rel).exists():
                missing.append(rel)
                continue
            key = f"{family}-{m.lower()}"
            assets[f"hero.{hero}.sheet.{key}"] = prov(
                import_stage2.grid_sheet(defringe(base / rel), f"wayfarer-{hero}-{key}", 2, 2, False), rel, edits="75 %"
            )
            count += 1
    # Shell pictures: the hero-select render and the expressions (the portrait is M38a's).
    SHELL.mkdir(parents=True, exist_ok=True)
    for suffix, out, width in (("SELECT", f"select-{hero}", 512), ("EXPRESSIONS", f"expressions-wayfarer-{hero}", 768)):
        p = source(base, folder, f"{prefix}-{suffix}")
        if p is None:
            missing.append(f"{prefix}-{suffix}")
            continue
        im = Image.open(p).convert("RGBA")
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        im.save(SHELL / f"{out}.webp", "WEBP", quality=88, method=6)
        count += 1
    return missing, count


def lineup(assets: dict, out: Path) -> None:
    rows: list[list[tuple[str, Image.Image]]] = []
    man = drawn(assets, "hero.mountain.s3.sheet.idle")
    for hero in FOUNDERS:
        k = f"hero.{hero}"
        ult = next(x for x in assets if x.startswith(f"{k}.pose.ultimate."))
        jab = next(x for x in assets if x.startswith(f"{k}.pose.standing."))
        figs = [
            ("Mountain", man),
            (f"{hero} idle", drawn(assets, f"{k}.sheet.idle")),
            ("walk", drawn(assets, f"{k}.sheet.walk")),
            ("run", drawn(assets, f"{k}.sheet.run", 1)),
            ("1st hit", drawn(assets, jab, 2)),
            ("ultimate", drawn(assets, ult, 2)),
            ("guard", drawn(assets, f"{k}.sheet.guard")),
            ("staff", drawn(assets, f"{k}.sheet.staff-a", 1)),
            ("hiking staff", drawn(assets, f"{k}.sheet.hike", 1)),
            ("pry bar", drawn(assets, f"{k}.sheet.prybar", 1)),
            ("cargo", drawn(assets, f"{k}.sheet.cargo", 1)),
            ("restrain", drawn(assets, f"{k}.sheet.restrain", 5)),
        ]
        rows.append(figs)
    pad = 20
    row_h = 40 + max(f.height for r in rows for _, f in r) + 40
    w = max(sum(f.width + pad for _, f in r) for r in rows) + pad
    img = Image.new("RGB", (w, row_h * len(rows)), (236, 232, 222))
    d = ImageDraw.Draw(img)
    for i, figs in enumerate(rows):
        floor_y = row_h * (i + 1) - 40
        idle_top = floor_y - figs[1][1].height
        d.line([(0, floor_y), (w, floor_y)], fill=(90, 90, 90), width=2)
        d.line([(0, idle_top), (w, idle_top)], fill=(200, 80, 60), width=1)
        d.line([(0, floor_y - MOUNTAIN_IDLE), (w, floor_y - MOUNTAIN_IDLE)], fill=(80, 120, 200), width=1)
        x = pad
        for n, f in figs:
            img.paste(f, (x, floor_y - f.height), f)
            d.text((x, floor_y + 8), f"{n} {f.height}px", fill=(30, 30, 30))
            x += f.width + pad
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
    missing: list[str] = []
    for hero in FOUNDERS:
        m, n = import_hero(base, assets, hero)
        print(f"{hero}: {n} sheets and pictures (with the M38a idle and portrait: {n + 2})")
        missing += m
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    if out:
        lineup(manifest["assets"], Path(out))
    if missing:
        print("missing:", ", ".join(missing))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
