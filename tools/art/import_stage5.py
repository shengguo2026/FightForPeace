#!/usr/bin/env python3
"""M32a: imports the approved Stage 5 systems art (Sheng Guo, Liang Zhen, the raiders, Rovan
Kest, the modern heroes' sabers, Qiao Lan and the village people, horses, wagon, props).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage5.py ../pictures/FightForPeace [--only=heroes,sabers,enemies,npcs,props]

What it does (codex_prompts_stage5.md; every gameplay sheet is a 3 x 2 grid unless named a
mounted grid; the approved "Use" files of APPROVED_VARIANTS.md, e.g. the `_v2` walks):
  * heroes: Young Sheng Guo (HERO-SHG) and Liang Zhen (HERO-LZ): the movement and reaction
    sheets (`hero.<id>.sheet.<key>`), one pose sheet per action named like the action
    (`hero.<id>.pose.<category>.<action>`), the four Stage 5 weapons with their walks
    (`vstaff`, `waxe`, `saber`, `whook` and `-walk`), the seven horse sheets (2 x 2,
    `horse-*`), withdraw-victory, and Liang's supporter and wagon-injury sheets. Each
    hero is fitted once, from idle cell 0, to the founders' standing height, and that one
    scale is used for all the hero's 3 x 2 sheets (B1, B5: the prompts draw every sheet
    of a character at one size).
  * sabers: the Raider Short Saber and its walk for the four modern heroes in the Stage 3
    outfit and the base outfit (`hero.<id>.sheet.saber`, `hero.<id>.base.sheet.saber`,
    `-walk`), fitted from the ready cell (1) like the Stage 4 tools.
  * enemies: the six raider roles and Rovan Kest (`enemy.<kit>.sheet.<suffix>`), fitted
    once from their idle; the mounted grids (Rovan's RIDE, GALLOP, CHARGE, DISMOUNT; the
    Mounted Raider's RIDE, GALLOP, ATTACK, DISMOUNT) as `mount-*` (2 x 2, no scale).
  * npcs: Qiao Lan, Oren, Zhao, the carter and the four people groups (pose, walk and the
    clerks' states) -> `npc.s5-<key>.sheet` / `.walk` / `.states`.
  * props: PROP-S5-* (3 x 2), VEH-S5-WAGON and VEH-S5-HORSES (2 x 2), VFX-S5-FIRE and
    VFX-S5-WARNINGS (3 x 2) -> `prop.s5-<name>`.

Other manifest entries are kept. Check by eye; record fixes in size_fixes.py (applied
last). Requires Pillow.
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

# Approved "Use" files (APPROVED_VARIANTS.md, Stage 5).
APPROVED = {
    "HERO-SHG-WALK": "HERO-SHG-WALK_v2.png",
    "HERO-SHG-RUN": "HERO-SHG-RUN_v2.png",
    "HERO-LZ-WALK": "HERO-LZ-WALK_v2.png",
    "HERO-LZ-RUN": "HERO-LZ-RUN_v2.png",
    "ENM-MERCHANT-IDLE": "ENM-MERCHANT-IDLE_v2.png",
    "ENM-MERCHANT-DISGUISE-WALK": "ENM-MERCHANT-DISGUISE-WALK_v2.png",
    "ENM-VETERAN-WALK": "ENM-VETERAN-WALK_v2.png",
    "ENM-VETERAN-FLEE": "ENM-VETERAN-FLEE_v2.png",
    "NPC-S5-QIAO-RUN": "NPC-S5-QIAO-RUN_v2.png",
    "NPC-S5-OREN-WALK": "NPC-S5-OREN-WALK_v2.png",
    "NPC-S5-RESERVE-WALK": "NPC-S5-RESERVE-WALK_v2.png",
    "NPC-S5-EVACUEES-WALK": "NPC-S5-EVACUEES-WALK_v2.png",
    "NPC-S5-CLERKS-WALK": "NPC-S5-CLERKS-WALK_v2.png",
}
import_art.APPROVED.update(APPROVED)

# hero id -> (folder, prefix, standing height in px).
HEROES = {
    "young-sheng-guo": ("heroes/sheng", "HERO-SHG", 296),
    "liang-zhen": ("heroes/liang", "HERO-LZ", 304),
}
COMMON = {
    "idle": "IDLE",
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
    "vstaff": "STAFF",
    "vstaff-walk": "STAFF-WALK",
    "waxe": "AXE",
    "waxe-walk": "AXE-WALK",
    "saber": "SABER",
    "saber-walk": "SABER-WALK",
    "whook": "HOOKPOLE",
    "whook-walk": "HOOKPOLE-WALK",
    "support": "SUPPORT",
    "wagon-injury": "WAGON-INJURY",
}
OPTIONAL = {"support", "wagon-injury"}
# M32c follow-up (lessons_learned Z1, codex_prompts_stage5_historical_weapons.md): every
# Stage 1 to 4 and Storm weapon with its walk, the rescue sheets, the Fire Bucket and the
# motorbike, for Academy Free Practice. Drawn on white (`_white.png`) and cut out with
# white_to_alpha.py into the plain names; a sheet that is not there yet is skipped (the
# weapon is then drawn over the stance, as before).
HISTORICAL_KIT = {
    "staff-a": "WORKSTAFF-A",
    "staff-b": "WORKSTAFF-B",
    "staff-walk": "WORKSTAFF-WALK",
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
    "axe": "WOODAXE",
    "axe-walk": "WOODAXE-WALK",
    "hammer": "HAMMER",
    "hammer-walk": "HAMMER-WALK",
    "hookpole": "RESCUEHOOKPOLE",
    "hookpole-walk": "RESCUEHOOKPOLE-WALK",
    "cudgel": "CUDGEL",
    "cudgel-walk": "CUDGEL-WALK",
    "utilhook": "UTILHOOK",
    "utilhook-walk": "UTILHOOK-WALK",
    "tireiron": "TIREIRON",
    "tireiron-walk": "TIREIRON-WALK",
    "hook-rescue": "HOOK-RESCUE",
    "rescue": "RESCUE",
    "hookstaff": "HOOKSTAFF",
    "hookstaff-walk": "HOOKSTAFF-WALK",
    "baton": "BATON",
    "baton-walk": "BATON-WALK",
    "bucket": "BUCKET",
    "bucket-walk": "BUCKET-WALK",
}
MOTORBIKE = ["RIDE", "ATTACK", "DEFENSE", "SPECIAL", "ULTIMATE", "STABILITY"]
HORSE = ["RIDE", "GALLOP", "ATTACK", "DEFENSE", "SPECIAL", "ULTIMATE", "STABILITY"]

MODERN = {
    "mountain": ("heroes/mountain", "HERO-MTN"),
    "river": ("heroes/river", "HERO-RIV"),
    "wind": ("heroes/wind", "HERO-WND"),
    "fire": ("heroes/fire", "HERO-FIR"),
}
READY_HEIGHT = 0.95

# kit -> (folder, prefix, idle suffix, sheet suffixes, standing height in px).
ENEMIES: dict[str, tuple[str, str, str, list[str], int]] = {
    "rovan": (
        "enemies/rovan",
        "ENM-ROVAN",
        "IDLE",
        ["IDLE", "WALK", "SABER", "SABER-IDLE", "SABER-WALK", "POLE", "LASTSTAND-A", "LASTSTAND-B", "HIT", "CAPTURE", "WITHDRAW", "WITHDRAW-EMPTY"],
        318,
    ),
    "merchant": ("enemies/merchant", "ENM-MERCHANT", "IDLE", ["IDLE", "DISGUISE-WALK", "ATTACK", "HIT", "WALK", "FLEE"], 300),
    "torch": ("enemies/torch", "ENM-TORCH", "IDLE", ["IDLE", "SABOTAGE", "ATTACK", "HIT", "WALK", "FLEE"], 296),
    "guard": ("enemies/guard", "ENM-GUARD", "IDLE", ["IDLE", "ATTACK", "PROTECT", "HIT", "WALK", "FLEE"], 312),
    "veteran": ("enemies/veteran", "ENM-VETERAN", "IDLE", ["IDLE", "FEINT", "HIT", "WALK", "FLEE"], 304),
    "fieldcaptain": ("enemies/fieldcaptain", "ENM-FCAPTAIN", "IDLE", ["IDLE", "ATTACK", "HIT", "WALK", "FLEE"], 306),
    "raidrider": ("enemies/raidrider", "ENM-RAIDRIDER", "FOOT", ["FOOT", "HIT", "WALK"], 302),
}
MOUNTED = {
    "rovan": ["RIDE", "GALLOP", "CHARGE", "DISMOUNT"],
    "raidrider": ["RIDE", "GALLOP", "ATTACK", "DISMOUNT"],
}

# key -> (pose or None, walk or None, states or None, standing height).
NPCS = {
    "qiao": ("NPC-S5-QIAO-WARNING", "NPC-S5-QIAO-RUN", None, 250),
    "oren": ("NPC-S5-OREN", "NPC-S5-OREN-WALK", None, 290),
    "zhao": ("NPC-S5-ZHAO", None, None, 280),
    "carter": ("NPC-S5-CARTER", None, None, 290),
    "workers": (None, "NPC-S5-WORKERS-WALK", None, 290),
    "reserve": (None, "NPC-S5-RESERVE-WALK", None, 290),
    "evacuees": (None, "NPC-S5-EVACUEES-WALK", None, 290),
    "clerks": (None, "NPC-S5-CLERKS-WALK", "NPC-S5-CLERKS-STATES", 290),
    # M32b (Guo 2026-12-07): the three People groups' Secure / Strained poses.
    "people": (None, None, "NPC-S5-PEOPLE-STATES", 290),
}
PROPS3 = ["WEAPONS", "FOOD", "EVIDENCE", "ENTRANCE", "RESERVE", "STOREHOUSE", "GATE"]
VEH2 = ["WAGON", "HORSES"]
VFX3 = ["FIRE", "WARNINGS"]


def height(entry: dict, cell: int) -> int:
    c = entry["sheet"]["cells"][cell] or next(x for x in entry["sheet"]["cells"] if x)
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
    if want("heroes"):
        for hero, (folder, prefix, target) in HEROES.items():
            idle = import_art.source(base, folder, f"{prefix}-IDLE")
            if idle is None:
                missing.append(f"{prefix}-IDLE")
                continue
            entry = import_art.convert(idle, f"{hero}-idle")
            scale = fit(entry, 0, target)
            print(f"{hero}: scale {scale}")
            for key, suffix in COMMON.items():
                p = import_art.source(base, folder, f"{prefix}-{suffix}")
                if p is None:
                    if key not in OPTIONAL:
                        missing.append(f"{prefix}-{suffix}")
                    continue
                e = import_art.convert(p, f"{hero}-{key}")
                e["sheet"]["scale"] = scale
                assets[f"hero.{hero}.sheet.{key}"] = prov(e, f"{folder}/{p.name}")
            for category, action in import_art.action_ids(hero):
                p = import_art.source(base, folder, f"{prefix}-{action.upper()}")
                if p is None:
                    continue  # drawn from a shared sheet (counter, grabs, team) or a conversion
                e = import_art.convert(p, f"{hero}-{action}")
                e["sheet"]["scale"] = scale
                assets[f"hero.{hero}.pose.{category}.{action}"] = prov(e, f"{folder}/{p.name}")
            for key, suffix in HISTORICAL_KIT.items():
                p = import_art.source(base, folder, f"{prefix}-{suffix}")
                if p is None:
                    continue
                e = import_art.convert(p, f"{hero}-{key}")
                e["sheet"]["scale"] = scale
                assets[f"hero.{hero}.sheet.{key}"] = prov(e, f"{folder}/{p.name}")
            for m in MOTORBIKE:
                rel = f"{folder}/{prefix}-MOUNT-{m}.png"
                if not (base / rel).exists():
                    continue
                key = f"mount-{m.lower()}"
                assets[f"hero.{hero}.sheet.{key}"] = prov(
                    import_stage2.grid_sheet(base / rel, f"{hero}-{key}", 2, 2, False), rel, edits="75 %"
                )
            for m in HORSE:
                rel = f"{folder}/{prefix}-HORSE-{m}.png"
                if not (base / rel).exists():
                    missing.append(rel)
                    continue
                key = f"horse-{m.lower()}"
                assets[f"hero.{hero}.sheet.{key}"] = prov(
                    import_stage2.grid_sheet(base / rel, f"{hero}-{key}", 2, 2, False), rel, edits="75 %"
                )
    # The Raider Saber (M32a) and the Fire Bucket (Batch H3, lesson Z1) for the modern heroes,
    # in both outfits, fitted to the idle and walk heights like the saber.
    for part, weapon in (("sabers", "SABER"), ("buckets", "BUCKET")):
        if not want(part):
            continue
        for hero, (folder, prefix) in MODERN.items():
            idle = assets.get(f"hero.{hero}.s3.sheet.idle") or assets[f"hero.{hero}.sheet.idle"]
            stand = height(idle, 0) * idle["sheet"].get("scale", 1) * READY_HEIGHT
            walk = assets.get(f"hero.{hero}.s3.sheet.walk") or assets[f"hero.{hero}.sheet.walk"]
            stride = height(walk, 0) * walk["sheet"].get("scale", 1)
            for twin, stem in (("sheet", f"{prefix}-{weapon}"), ("base.sheet", f"{prefix}-BASE-{weapon}")):
                for suffix, cell, target in (("", 1, stand), ("-WALK", 0, stride)):
                    p = import_art.source(base, folder, f"{stem}{suffix}")
                    if p is None:
                        missing.append(f"{stem}{suffix}")
                        continue
                    key = weapon.lower() + suffix.lower()
                    name = f"{hero}-{key}" if twin == "sheet" else f"{hero}-base-{key}"
                    e = import_art.convert(p, name)
                    e["sheet"]["scale"] = fit(e, cell, target)
                    assets[f"hero.{hero}.{twin}.{key}"] = prov(e, f"{folder}/{p.name}")
    if want("enemies"):
        for kit, (folder, prefix, idle, sheets, target) in ENEMIES.items():
            scale: float | None = None
            for suffix in [idle] + [s for s in sheets if s != idle]:
                p = import_art.source(base, folder, f"{prefix}-{suffix}")
                if p is None:
                    missing.append(f"{prefix}-{suffix}")
                    continue
                key = suffix.lower()
                e = import_art.convert(p, f"{kit}-{key}")
                if scale is None:
                    scale = fit(e, 0, target)
                    print(f"{kit}: scale {scale}")
                e["sheet"]["scale"] = scale
                assets[f"enemy.{kit}.sheet.{key}"] = prov(e, f"{folder}/{p.name}")
        for kit, grids in MOUNTED.items():
            folder, prefix = ENEMIES[kit][0], ENEMIES[kit][1]
            for m in grids:
                rel = f"{folder}/{prefix}-{m}.png"
                if not (base / rel).exists():
                    missing.append(rel)
                    continue
                key = f"mount-{m.lower()}"
                assets[f"enemy.{kit}.sheet.{key}"] = prov(
                    import_stage2.grid_sheet(base / rel, f"{kit}-{key}", 2, 2, False), rel, edits="75 %"
                )
    if want("npcs"):
        for key, (pose, walk, states, target) in NPCS.items():
            for part, stem in (("sheet", pose), ("walk", walk), ("states", states)):
                if stem is None:
                    continue
                name = import_art.APPROVED.get(stem, f"{stem}.png")
                rel = f"npcs/{name}"
                if not (base / rel).exists():
                    missing.append(rel)
                    continue
                e = import_stage2.grid_sheet(base / rel, f"npc-s5-{key}-{part}", 3, 2, False, clear=16)
                e["sheet"]["scale"] = fit(e, 0, target)
                assets[f"npc.s5-{key}.{part}"] = prov(e, rel, edits="75 %")
    if want("props"):
        groups = [
            *((f"props/PROP-S5-{p}.png", f"prop.s5-{p.lower()}", 3, 2) for p in PROPS3),
            *((f"vehicles/VEH-S5-{p}.png", f"prop.s5-{p.lower()}", 2, 2) for p in VEH2),
            *((f"vfx/VFX-S5-{p}.png", f"prop.s5-{p.lower()}", 3, 2) for p in VFX3),
        ]
        for rel, key, cols, rows in groups:
            if not (base / rel).exists():
                missing.append(rel)
                continue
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
