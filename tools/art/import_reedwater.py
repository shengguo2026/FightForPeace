#!/usr/bin/env python3
"""M33a: imports the approved *No Escape at Reedwater* systems art (Lin Lan's core kit, the
founders' restraint sheets, the Reedwater band, the three lieutenants, Cassian Rook, the
civilians, witnesses and Council team, the props, bikes and effects).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_reedwater.py ../pictures/FightForPeace [--only=lin,restrain,enemies,npcs,props]

What it does (codex_prompts_no_escape_at_reedwater.md; every gameplay sheet is a 3 x 2 grid
unless named a mounted grid; the approved "Use" files of APPROVED_VARIANTS.md):
  * lin: Lin Lan (HERO-LIN) movement and reaction sheets (`hero.lin-lan.sheet.<key>`), one
    pose sheet per action named like the action (`hero.lin-lan.pose.<category>.<action>`),
    the Custody Arsenal tools on her HOOKSTAFF and BATON sheets with their walks, and her
    RESTRAIN sheet. Fitted once, from idle cell 0, to 0.97 x Mountain's idle (296 px drawn:
    287 px; M33a plan, Phase A scale check). Her other weapons, horse and motorbike sheets
    are M33c.
  * restrain: the founders' RESTRAIN sheets in both outfits (`hero.<id>.sheet.restrain`,
    `hero.<id>.base.sheet.restrain`), fitted from the standing-back cell (5) to the idle.
  * enemies: the six band roles, the three lieutenants (HIT-CUSTODY imported as `hit`) and
    Cassian Rook (`enemy.<kit>.sheet.<suffix>`), fitted once from their idle; the mounted
    grids (RIDE, MOUNT-ATTACK, DISMOUNT) as `mount-ride`, `mount-attack`, `mount-dismount`
    (2 x 2, no scale). Targets: Cassian 1.05 (311 px), Hu Dagang 1.0, every other adult 1.0.
  * npcs: the six civilians, two witnesses, officer, medic (`npc.rw-<key>.walk`) and the
    zone, witness and Council pose sheets (`npc.rw-<sheet>`); Grandpa Yu and He Ping 0.92.
  * props: PROP-RW-* (3 x 2), VEH-RW-BIKES (3 x 2) and VFX-RW-SHEET (3 x 2) ->
    `prop.rw-<name>`.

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

# Approved "Use" files (APPROVED_VARIANTS.md, Reedwater).
APPROVED = {
    "HERO-LIN-WALK": "HERO-LIN-WALK_v3.png",
    "HERO-LIN-RUN": "HERO-LIN-RUN_v2.png",
    "HERO-LIN-HOOKSTAFF-WALK": "HERO-LIN-HOOKSTAFF-WALK_v2.png",
    "ENM-TOLLENF-IDLE": "ENM-TOLLENF-IDLE_v2.png",
    "ENM-SIGRUN-IDLE": "ENM-SIGRUN-IDLE_v2.png",
    "ENM-WINCHLT-CUSTODY-WALK": "ENM-WINCHLT-CUSTODY-WALK_v2.png",
    "PROP-RW-TOOLS": "PROP-RW-TOOLS_v2.png",
}
import_art.APPROVED.update(APPROVED)
# The approved Signal Runner walk was delivered in its own folder.
MOVED = {"ENM-SIGRUN-WALK": "enemies/sigrun/ENM-SIGRUN-WALK_v2.png"}

MOUNTAIN_IDLE = 296
LIN = ("lin-lan", "heroes/linlan", "HERO-LIN", round(0.97 * MOUNTAIN_IDLE))
LIN_SHEETS = {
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
    # The Custody Arsenal (HOOKSTAFF: 0 pickup, 1 ready, 2 pull, 3 sweep, 4 air down strike,
    # 5 throw; BATON: 0 pickup, 1 ready, 2 flick, 3 air, 4 low, 5 toss) and the restraint.
    "hookstaff": "HOOKSTAFF",
    "hookstaff-walk": "HOOKSTAFF-WALK",
    "baton": "BATON",
    "baton-walk": "BATON-WALK",
    "restrain": "RESTRAIN",
}

FOUNDERS = {
    "mountain": ("heroes/mountain", "HERO-MTN"),
    "river": ("heroes/river", "HERO-RIV"),
    "wind": ("heroes/wind", "HERO-WND"),
    "fire": ("heroes/fire", "HERO-FIR"),
}

# kit -> (folder, prefix, idle suffix, sheet suffixes, standing height in px).
ENEMIES: dict[str, tuple[str, str, str, list[str], int]] = {
    "tollenforcer": ("enemies/tollenforcer", "ENM-TOLLENF", "IDLE", ["ATTACK", "INTIMIDATE", "HIT", "WALK", "FLEE"], 296),
    "signalrunner": ("enemies/signalrunner", "ENM-SIGRUN", "IDLE", ["ATTACK", "SIGNAL", "HIT", "WALK", "RUN"], 296),
    "cargoctl": ("enemies/cargoctl", "ENM-CARGOCTL", "IDLE", ["ATTACK", "WINCH", "HIT", "WALK", "FLEE"], 296),
    "bikeint": ("enemies/bikeint", "ENM-BIKEINT", "IDLE", ["ATTACK", "HIT", "WALK", "FLEE"], 296),
    "ferryfeint": ("enemies/ferryfeint", "ENM-FERRYFEINT", "IDLE", ["ATTACK", "HIT", "WALK", "FLEE"], 296),
    "lockcpt": ("enemies/lockcpt", "ENM-LOCKCPT", "IDLE", ["ATTACK", "BARRIER", "HIT", "WALK", "FLEE"], 296),
    "relaylt": ("enemies/relaylt", "ENM-RELAYLT", "IDLE", ["ATTACK", "RELAY", "HIT-CUSTODY", "WALK", "RUN", "CUSTODY-WALK"], 296),
    # Hu Dagang: drawn the same height as the others (accepted at review 19).
    "winchlt": ("enemies/winchlt", "ENM-WINCHLT", "IDLE", ["ATTACK", "WINCH", "HIT-CUSTODY", "WALK", "RUN", "CUSTODY-WALK"], 296),
    "bikecpt": ("enemies/bikecpt", "ENM-BIKECPT", "IDLE", ["ATTACK", "HIT-CUSTODY", "WALK", "RUN", "CUSTODY-WALK"], 296),
    # Cassian Rook: 1.05 x Mountain (older, heavier; the spec's look).
    "cassian": (
        "enemies/cassian",
        "ENM-CASSIAN",
        "IDLE",
        ["WALK", "RUN", "ATTACK-A", "ATTACK-B", "CLINCH", "GUARD", "LASTGATE", "HIT", "CUSTODY", "CUSTODY-WALK"],
        round(1.05 * MOUNTAIN_IDLE),
    ),
}
# The lieutenants' HIT-CUSTODY sheet serves as their HIT sheet.
RENAMED = {"HIT-CUSTODY": "hit"}
MOUNTED = {
    "cassian": {"RIDE": "mount-ride", "MOUNT-ATTACK": "mount-attack", "DISMOUNT": "mount-dismount"},
    "bikeint": {"RIDE": "mount-ride", "MOUNT-ATTACK": "mount-attack", "DISMOUNT": "mount-dismount"},
    "bikecpt": {"RIDE": "mount-ride", "MOUNT-ATTACK": "mount-attack", "DISMOUNT": "mount-dismount"},
}

# key -> standing height (walk sheets npcs/NPC-RW-<KEY>-WALK).
NPC_WALKS = {
    "gufen": 296,
    "taoyu": 296,
    "makun": 296,
    "luqing": 296,
    "heping": round(0.92 * MOUNTAIN_IDLE),
    "yubo": round(0.92 * MOUNTAIN_IDLE),
    "peng": 296,
    "ada": 296,
    "officer": 296,
    "medic": 296,
}
# Pose sheets (3 x 2): ZONE-STATES and ZONE-DISRUPTED (0 Gu Fen, 1 Tao Yu, 2 Ma Kun, 3 Lu Qing,
# 4 He Ping, 5 Grandpa Yu), WITNESSES, COUNCIL (0 steward wave, 1 steward barrier, 2 medic
# kneeling, 3 medic closing, 4 officer at the wrist, 5 officer tablet).
NPC_SHEETS = {"zone-states": "ZONE-STATES", "zone-disrupted": "ZONE-DISRUPTED", "witnesses": "WITNESSES", "council": "COUNCIL"}
PROPS3 = ["TOOLS", "FOOD", "RELAY", "WINCH", "MARKET", "WAREHOUSE", "CRANE", "PLATFORM", "DECK", "TOLLGATE", "PROTECTED", "MARKS"]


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
    if want("lin"):
        hero, folder, prefix, target = LIN
        idle = import_art.source(base, folder, f"{prefix}-IDLE")
        if idle is None:
            raise SystemExit(f"missing {prefix}-IDLE")
        scale = fit(import_art.convert(idle, f"{hero}-idle"), 0, target)
        print(f"{hero}: scale {scale} (target {target} px)")
        for key, suffix in LIN_SHEETS.items():
            p = import_art.source(base, folder, f"{prefix}-{suffix}")
            if p is None:
                missing.append(f"{prefix}-{suffix}")
                continue
            e = import_art.convert(p, f"{hero}-{key}")
            e["sheet"]["scale"] = scale
            assets[f"hero.{hero}.sheet.{key}"] = prov(e, f"{folder}/{p.name}")
        for category, action in import_art.action_ids(hero):
            p = import_art.source(base, folder, f"{prefix}-{action.upper()}")
            if p is None:
                continue  # drawn from a shared sheet (counter, grabs, team) or a follow-up
            e = import_art.convert(p, f"{hero}-{action}")
            e["sheet"]["scale"] = scale
            assets[f"hero.{hero}.pose.{category}.{action}"] = prov(e, f"{folder}/{p.name}")
    if want("restrain"):
        # Fitted from the standing-back cell (5) to the idle height of the outfit.
        for hero, (folder, prefix) in FOUNDERS.items():
            for twin, stem, idle_key in (
                ("sheet", f"{prefix}-RESTRAIN", f"hero.{hero}.s3.sheet.idle"),
                ("base.sheet", f"{prefix}-BASE-RESTRAIN", f"hero.{hero}.sheet.idle"),
            ):
                p = import_art.source(base, folder, stem)
                if p is None:
                    missing.append(stem)
                    continue
                idle = assets.get(idle_key) or assets[f"hero.{hero}.sheet.idle"]
                stand = height(idle, 0) * idle["sheet"].get("scale", 1)
                name = f"{hero}-restrain" if twin == "sheet" else f"{hero}-base-restrain"
                e = import_art.convert(p, name)
                e["sheet"]["scale"] = fit(e, 5, stand)
                assets[f"hero.{hero}.{twin}.restrain"] = prov(e, f"{folder}/{p.name}")
    if want("enemies"):
        for kit, (folder, prefix, idle, sheets, target) in ENEMIES.items():
            scale: float | None = None
            for suffix in [idle] + sheets:
                stem = f"{prefix}-{suffix}"
                p = base / MOVED[stem] if stem in MOVED else import_art.source(base, folder, stem)
                if p is None or not p.exists():
                    missing.append(stem)
                    continue
                key = RENAMED.get(suffix, suffix.lower())
                e = import_art.convert(p, f"{kit}-{key}")
                if scale is None:
                    scale = fit(e, 0, target)
                    print(f"{kit}: scale {scale} (target {target} px)")
                e["sheet"]["scale"] = scale
                assets[f"enemy.{kit}.sheet.{key}"] = prov(e, str(p.relative_to(base)))
        for kit, grids in MOUNTED.items():
            folder, prefix = ENEMIES[kit][0], ENEMIES[kit][1]
            for m, key in grids.items():
                rel = f"{folder}/{prefix}-{m}.png"
                if not (base / rel).exists():
                    missing.append(rel)
                    continue
                assets[f"enemy.{kit}.sheet.{key}"] = prov(
                    import_stage2.grid_sheet(base / rel, f"{kit}-{key}", 2, 2, False), rel, edits="75 %"
                )
    if want("npcs"):
        for key, target in NPC_WALKS.items():
            rel = f"npcs/NPC-RW-{key.upper()}-WALK.png"
            if not (base / rel).exists():
                missing.append(rel)
                continue
            e = import_stage2.grid_sheet(base / rel, f"npc-rw-{key}-walk", 3, 2, False, clear=16)
            e["sheet"]["scale"] = fit(e, 0, target)
            assets[f"npc.rw-{key}.walk"] = prov(e, rel, edits="75 %")
        for key, stem in NPC_SHEETS.items():
            rel = f"npcs/NPC-RW-{stem}.png"
            if not (base / rel).exists():
                missing.append(rel)
                continue
            e = import_stage2.grid_sheet(base / rel, f"npc-rw-{key}", 3, 2, False, clear=16)
            e["sheet"]["scale"] = fit(e, 0, 296)
            assets[f"npc.rw-{key}"] = prov(e, rel, edits="75 %")
    if want("props"):
        groups = [
            *((f"props/{import_art.APPROVED.get(f'PROP-RW-{p}', f'PROP-RW-{p}.png')}", f"prop.rw-{p.lower()}") for p in PROPS3),
            ("vehicles/VEH-RW-BIKES.png", "prop.rw-bikes"),
            ("vfx/VFX-RW-SHEET.png", "prop.rw-vfx"),
        ]
        for rel, key in groups:
            if not (base / rel).exists():
                missing.append(rel)
                continue
            assets[key] = prov(
                import_stage2.grid_sheet(base / rel, key.replace(".", "-"), 3, 2, False), rel, edits="75 %"
            )
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    if missing:
        print("missing:", ", ".join(missing))


if __name__ == "__main__":
    main()
