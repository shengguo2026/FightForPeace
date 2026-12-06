#!/usr/bin/env python3
"""M30: imports the approved *Storm over Qinglan* art and story media.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_storm.py ../pictures/FightForPeace [--only=enemies,heroes,npcs,props,env,clips,stills,shell]

What it does (APPROVED_VARIANTS.md Storm #001-#128, "Use" files only):
  * enemies: Mara Venn (idle-walk, walk, hook A and B, hook jam, clinch, strikes, brake,
    defense, hit, capture) and the six Storm roles (Pass Brawler, Relief Snatcher, Hook
    Looter, Timber Breaker, Rainstep Feinter from enemies/feinter, Signal Caller)
    -> `enemy.<kit>.sheet.<suffix>` (3 x 2).
  * heroes: each hero's Rescue Hook Pole (`hookpole`, its walk `hookpole-walk`), the
    rescue actions (`hook-rescue`), the Wooden Cudgel (`cudgel`) and the Short Utility
    Hook (`utilhook`) -> `hero.<id>.sheet.<key>`. They are drawn in the Stage 3 outfit,
    which the Storm rooms dress the heroes in.
  * npcs: the three rescue groups' leads (Dr. Lu Ya: the clinic team, Bao Shun: the bridge
    workers, the schoolteacher: the tunnel residents), pose sheet and walk
    -> `npc.s3-<unit id>.sheet` / `.walk` (the M28 objectives view draws them).
  * props: weapons, food, objectives, timber, wagon, branch, marks and the two VFX sheets
    -> `prop.sq-<name>` (3 x 2 grids).
  * env: the six Storm areas (environments/storm) -> `bg.storm.<area>.<layer>` (the bridge
    area is `stormbridge`: Stage 1 owns `bridge`).
  * clips: the W01 and W02 Flow clips (-v2) -> 960 px MP4, **audio stripped**
    (`cine.storm.w01`, `cine.storm.w02`).
  * stills: each Storm Warning and After the Storm scene's start and end pictures, the
    A-SECURE and A-STRAINED inserts, the briefing and Mara's entrance -> art/shell/sq-*.webp
    (`story.storm.<code>`).
  * shell: the Hub card key art, the Qinglan Rescue Knot emblem, the Museum's Qinglan
    Community Rescue Archive and the two branch artifacts, and the icon sheets.

Other manifest entries are kept. Requires Pillow and ffmpeg/ffprobe on PATH.
Music is built by tools/audio/build_storm_score.py.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import size_fixes  # noqa: E402
import import_art  # noqa: E402  (3 x 2 sheet and layer conversion)
import import_stage2  # noqa: E402  (grid sheets, clips, stills, provenance)

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "apps/game/public"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"

# kit -> (folder, prefix, sheet suffixes). The Storm sheets were packed at one scale per
# sheet with the feet on the ground line (APPROVED_VARIANTS.md Storm #043-#081).
ENEMIES: dict[str, tuple[str, str, list[str]]] = {
    "mara": (
        "enemies/mara",
        "ENM-MARA",
        ["IDLE-WALK", "WALK", "WALK-HANDLE", "HOOK-A", "HOOK-B", "HOOK-JAM", "CLINCH", "STRIKES", "BRAKE", "DEFENSE", "HIT", "CAPTURE"],
    ),
    "brawler": ("enemies/brawler", "ENM-BRAWLER", ["IDLE-WALK", "ATTACK", "HIT", "WALK"]),
    "snatcher": ("enemies/snatcher", "ENM-SNATCHER", ["IDLE-RUN", "CARRY", "HIT", "RUN"]),
    "hooklooter": ("enemies/hooklooter", "ENM-HOOKLOOTER", ["IDLE-WALK", "ATTACK", "HIT", "WALK"]),
    "breaker": ("enemies/breaker", "ENM-BREAKER", ["IDLE-WALK", "ATTACK", "HIT", "WALK"]),
    "rainfeinter": ("enemies/feinter", "ENM-FEINTER", ["IDLE-WALK", "FEINT", "HIT", "WALK"]),
    "caller": ("enemies/caller", "ENM-CALLER", ["IDLE-WALK", "WHISTLE", "HIT", "WALK"]),
}
# The Storm sheets stand about 400-410 px like the Stage 3 roles drawn at 0.85-0.9.
ENEMY_SCALE = 0.88
# Mara Venn is the Storm boss: at 0.88 her idle stood 281 px, below the heroes (288-304 px)
# (Guo, 2026-11-29). At 1.0 she stands about 319 px, like Marek (Stage 2), under Garran.
KIT_SCALE = {"mara": 1.0}
# Mara's action sheets were packed with a larger figure than her idle and walk sheets
# (Guo, 2026-11-29: she grew at each phase change). Matched to the walk by boot length (a
# pose-independent size) and checked by head size; HOOK-JAM by its cell 5 (her stance).
SHEET_SCALE = {
    "mara": {
        "hook-a": 0.95,
        "hook-b": 0.92,
        "hook-jam": 0.8,
        "brake": 0.85,
        "clinch": 0.82,
        "strikes": 0.84,
        "defense": 0.98,
        "hit": 0.94,
    },
}

HEROES = {
    "mountain": ("heroes/mountain", "HERO-MTN"),
    "river": ("heroes/river", "HERO-RIV"),
    "wind": ("heroes/wind", "HERO-WND"),
    "fire": ("heroes/fire", "HERO-FIR"),
}
# Weapon sheet key -> sheet suffix (3 x 2). The hook pole walk is a 3 x 2 grid (75 %).
WEAPONS = {"hookpole": "HOOKPOLE", "hook-rescue": "HOOK-RESCUE", "cudgel": "CUDGEL", "utilhook": "UTILHOOK"}
WIDE = {"hookpole", "hook-rescue"}
WALKS = {"hookpole-walk": "HOOKPOLE-WALK"}
# The Storm hero sheets were packed at the Stage 3 hookstaff scale (#023: 1.143 x Flow).
WEAPON_SCALE = 0.9
WALK_SCALE = 0.86

# Rescue group leads: unit id -> (pose sheet, walk sheet).
NPCS = {
    "lu-ya": ("NPC-SQ-CLINIC.png", "NPC-SQ-CLINIC-WALK.png"),
    "bao-shun": ("NPC-SQ-WORKERS.png", "NPC-SQ-WORKERS-WALK.png"),
    "teacher": ("NPC-SQ-RESIDENTS.png", "NPC-SQ-RESIDENTS-WALK.png"),
}

PROPS = {
    "weapons": "props/PROP-SQ-WEAPONS.png",
    "food": "props/PROP-SQ-FOOD.png",
    "objectives": "props/PROP-SQ-OBJECTIVES.png",
    "timber": "props/PROP-SQ-TIMBER.png",
    "wagon": "props/PROP-SQ-WAGON.png",
    "branch": "props/PROP-SQ-BRANCH.png",
    "marks": "props/PROP-SQ-MARKS_v2.png",
    "storm": "vfx/VFX-SQ-STORM.png",
    "warnings": "vfx/VFX-SQ-WARNINGS.png",
}

# Area id (stage data) -> environments/storm file prefix.
AREAS = {
    "staging": "STAGING",
    "runoff": "RUNOFF",
    "stormbridge": "BRIDGE",
    "tunnel": "TUNNEL",
    "turnout": "TURNOUT",
    "storehouse": "STOREHOUSE",
}
LAYERS = ["FAR", "MID", "FLOOR", "FG"]
# The middle layer stands on the floor's top edge by its lowest opaque pixel. The storehouse
# (redrawn, #117 v2) stands on the terrace base; its plinth and porch steps run on behind
# the floor. The turnout (redrawn, #112 v2) stands on one ground line and needs no override.
MID_BOTTOM = {"storehouse": 665}

CLIPS = {"w01": "W01-storm-reaches-qinglan-v2.mp4", "w02": "W02-clinic-van-trapped-v2.mp4"}
# Still sequences: code -> (start picture, end picture).
SCENES: dict[str, tuple[str, str]] = {
    "w01": ("W01-storm-reaches-qinglan-start-v1.png", "W01-storm-reaches-qinglan-end-v1.png"),
    "w02": ("W02-clinic-van-trapped-start-v1.png", "W02-clinic-van-trapped-end-v1.png"),
    "w03": ("W03-distress-call-start-v1.png", "W03-distress-call-end-v1.png"),
    "a01": ("A01-shelter-start-v1.png", "A01-shelter-end-v1.png"),
    "a02": ("A02-medical-check-start-v1.png", "A02-medical-check-end-v1.png"),
    "a03": ("A03-bridge-repair-start-v1.png", "A03-bridge-repair-end-v1.png"),
}
STILLS = {
    "a-secure": "A-SECURE-v1.png",
    "a-strained": "A-STRAINED-v1.png",
    "brief": "SQ-BRIEF-v1.png",
    "mara-entrance": "SQ-MARA-ENTRANCE-v1.png",
}

SHELL = [
    ("ui/KEYART-SQ-CARD.png", "keyart-sq-card", 1536, 82),
    ("ui/UI-BADGE-RESCUE-KNOT.png", "badge-rescue-knot", 256, 88),
    ("ui/UI-SQ-MUSEUM-ARCHIVE.png", "artifact-qinglan-community-rescue-archive", 512, 88),
    ("ui/UI-SQ-ACH-A.png", "icons-ach-sq-a", 768, 88),
    ("ui/UI-SQ-ACH-B.png", "icons-ach-sq-b", 768, 88),
    ("ui/UI-SQ-ICONS-ITEMS.png", "icons-items-sq", 768, 88),
]
# The two branch artifacts are cells of the objective icon sheet (#125: 5 the warning
# relay, 6 the storehouse door): (source, cell, output name).
ARTIFACT_CELLS = [
    ("ui/UI-SQ-ACH-B.png", 4, "artifact-storm-relay-log"),
    ("ui/UI-SQ-ACH-B.png", 5, "artifact-storehouse-ledger"),
]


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
        for kit, (folder, prefix, sheets) in ENEMIES.items():
            for suffix in sheets:
                p = import_art.source(base, folder, f"{prefix}-{suffix}")
                if p is None:
                    missing.append(f"{prefix}-{suffix}")
                    continue
                key = suffix.lower()
                entry = import_art.convert(p, f"{kit}-{key}")
                entry["sheet"]["scale"] = SHEET_SCALE.get(kit, {}).get(key, KIT_SCALE.get(kit, ENEMY_SCALE))
                assets[f"enemy.{kit}.sheet.{key}"] = prov(entry, f"{folder}/{p.name}")
    if want("heroes"):
        for hero, (folder, prefix) in HEROES.items():
            for key, suffix in WEAPONS.items():
                p = import_art.source(base, folder, f"{prefix}-{suffix}")
                if p is None:
                    missing.append(f"{prefix}-{suffix}")
                    continue
                entry = import_art.convert(p, f"{hero}-{key}", key in WIDE)
                entry["sheet"]["scale"] = WEAPON_SCALE
                assets[f"hero.{hero}.sheet.{key}"] = prov(entry, f"{folder}/{p.name}")
            for key, suffix in WALKS.items():
                w = base / folder / f"{prefix}-{suffix}.png"
                if not w.exists():
                    missing.append(w.name)
                    continue
                entry = import_stage2.grid_sheet(w, f"{hero}-{key}", 3, 2, False, clear=16)
                entry["sheet"]["scale"] = WALK_SCALE
                assets[f"hero.{hero}.sheet.{key}"] = prov(entry, f"{folder}/{w.name}", edits="75 %")
    if want("npcs"):
        for key, (pose, walk) in NPCS.items():
            entry = import_stage2.grid_sheet(base / "npcs" / pose, f"npc-sq-{key}", 3, 2, False)
            entry["sheet"]["scale"] = 0.85
            assets[f"npc.s3-{key}.sheet"] = prov(entry, f"npcs/{pose}", edits="75 %")
            entry = import_stage2.grid_sheet(base / "npcs" / walk, f"npc-sq-{key}-walk", 3, 2, False, clear=16)
            entry["sheet"]["scale"] = 0.84
            assets[f"npc.s3-{key}.walk"] = prov(entry, f"npcs/{walk}", edits="75 %")
    if want("props"):
        for name, rel in PROPS.items():
            key = f"prop.sq-{name}"
            assets[key] = prov(
                import_stage2.grid_sheet(base / rel, f"prop-sq-{name}", 3, 2, False), rel, edits="75 %"
            )
    if want("env"):
        folder = "environments/storm"
        for area, stem0 in AREAS.items():
            for layer in LAYERS:
                stem = f"ENV-{stem0}-{layer}"
                p = import_art.source(base, folder, stem)
                if p is None:
                    missing.append(stem)
                    continue
                entry = import_art.convert_layer(p, f"bg-sq-{area}-{layer.lower()}", False)
                if layer == "MID" and area in MID_BOTTOM:
                    entry["layer"]["bottom"] = MID_BOTTOM[area]
                assets[f"bg.storm.{area}.{layer.lower()}"] = prov(entry, f"{folder}/{p.name}")
    story = base / "story/storm"
    if want("clips"):
        for code, name in CLIPS.items():
            meta = import_stage2.clip(story / name, f"sq-{code}", None)
            assets[f"cine.storm.{code}"] = prov(
                {"url": meta["mp4"], "video": meta},
                f"story/storm/{name}",
                "Google Flow (Veo)",
                f"audio track removed; {import_stage2.WIDTH} px H.264 CRF 30",
            )
    if want("stills"):
        for code, (start, end) in SCENES.items():
            assets[f"story.storm.{code}"] = prov(
                {"url": import_stage2.still(story / start, f"sq-{code}")}, f"story/storm/{start}"
            )
            assets[f"story.storm.{code}-end"] = prov(
                {"url": import_stage2.still(story / end, f"sq-{code}-end")}, f"story/storm/{end}"
            )
        for code, name in STILLS.items():
            assets[f"story.storm.{code}"] = prov(
                {"url": import_stage2.still(story / name, f"sq-{code}")}, f"story/storm/{name}"
            )
    if want("shell"):
        out = PUBLIC / "art/shell"
        for rel, name, width, quality in SHELL:
            im = Image.open(base / rel)
            im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
            im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
            im.save(out / f"{name}.webp", "WEBP", quality=quality, method=6)
            print(f"art/shell/{name}.webp {(out / f'{name}.webp').stat().st_size // 1024} KB")
        for rel, cell, name in ARTIFACT_CELLS:
            im = Image.open(base / rel).convert("RGBA")
            w, h = im.width // 3, im.height // 2
            im = im.crop(((cell % 3) * w, (cell // 3) * h, (cell % 3 + 1) * w, (cell // 3 + 1) * h))
            im.save(out / f"{name}.webp", "WEBP", quality=88, method=6)
            print(f"art/shell/{name}.webp {(out / f'{name}.webp').stat().st_size // 1024} KB")
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    if missing:
        print("missing:", ", ".join(missing))


if __name__ == "__main__":
    main()
