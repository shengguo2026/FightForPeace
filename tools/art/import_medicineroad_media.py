#!/usr/bin/env python3
"""M34a: imports the approved *The Medicine Road* story stills, briefing backdrop and title loop.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_medicineroad_media.py ../pictures/FightForPeace [--only=stills,f01]

What it does (APPROVED_VARIANTS.md "Use" files only; BL01 end is v2, BL02 start the mirrored
v2, MR-F01 start v2):
  * stills: the start and end pictures of `cine.medicine-road.before-the-long-road`
    (BL01–BL04) and of `cine.medicine-road.road-reaches-them` (RR01–RR04) as
    `story.medicine-road.<code>` and `story.medicine-road.<code>-end`; the five coda inserts
    (I01–I05), the briefing backdrop (MR-BRIEF) and Luo Jian's demand -> art/shell/mr-*.webp.
  * f01: the MR-F01 forest-switchbacks loop with its breeze (`cine.medicine-road.f01`, made
    seamless at approval) and its v2 start still (`story.medicine-road.f01-start`).

M34d:
  * backdrops: the B7 layers of the eight places (#152-#183, `environments/medicineroad`,
    `ENV-MR-<PLACE>-<LAYER>.png`) -> `bg.medicineroad.<area>.<layer>`.
  * shell: the B8 Hub key art, speaker portraits, Luo Jian's expressions, the HUD icon sheets,
    the achievement sheet, the Six-Case Convoy emblem and the three Museum renders, and the B9
    Clinic Route Patrol colourway previews -> art/shell/*.webp.

The eleven music files are built by tools/audio/build_medicineroad_score.py.

Other manifest entries are kept. Requires Pillow and ffmpeg.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import size_fixes  # noqa: E402
import import_art  # noqa: E402  (layer conversion)
import import_stage2  # noqa: E402  (still, provenance)

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "apps/game/public"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"

# Still sequences: code -> (start picture, end picture), approved variants.
SCENES: dict[str, tuple[str, str]] = {
    "bl01": ("MR-BL01-six-cases-checked-start-v1.png", "MR-BL01-six-cases-checked-end-v2.png"),
    "bl02": ("MR-BL02-remote-need-start-v2.png", "MR-BL02-remote-need-end-v1.png"),
    "bl03": ("MR-BL03-bikes-ready-start-v1.png", "MR-BL03-bikes-ready-end-v1.png"),
    "bl04": ("MR-BL04-dawn-departure-start-v1.png", "MR-BL04-dawn-departure-end-v1.png"),
    "rr01": ("MR-RR01-luo-in-custody-start-v1.png", "MR-RR01-luo-in-custody-end-v1.png"),
    "rr02": ("MR-RR02-cases-received-start-v1.png", "MR-RR02-cases-received-end-v1.png"),
    "rr03": ("MR-RR03-distribution-begins-start-v1.png", "MR-RR03-distribution-begins-end-v1.png"),
    "rr04": ("MR-RR04-another-route-start-v1.png", "MR-RR04-another-route-end-v1.png"),
}
STILLS = {
    "i01": "MR-I01-every-seal-intact-v1.png",
    "i02": "MR-I02-scuffed-seal-accepted-v1.png",
    "i03": "MR-I03-truck-stabilized-v1.png",
    "i04": "MR-I04-beacon-lit-v1.png",
    "i05": "MR-I05-parcel-delivered-v1.png",
    "brief": "MR-BRIEF-briefing-v1.png",
    "luo-demand": "MR-LUO-DEMAND-luo-demand-v1.png",
}
# Made in Google Flow (APPROVED_VARIANTS.md): RR04 both pictures and the five inserts.
FLOW = {"rr04", "rr04-end", "i01", "i02", "i03", "i04", "i05"}


# M34d: area id (MEDICINE_ROAD_ROOM_AREA) -> environments/medicineroad file prefix.
AREAS = {
    "yard": "YARD",
    "switchbacks": "SWITCHBACKS",
    "tunnel": "TUNNEL",
    "beacon": "BEACON",
    "viaduct": "VIADUCT",
    "turnout": "TURNOUT",
    "footpath": "FOOTPATH",
    "clinic": "CLINIC",
}
LAYERS = ["FAR", "MID", "FLOOR", "FG"]

# M34d shell pictures: (source, output name, width, quality).
SHELL = [
    ("ui/KEYART-MR-CARD.png", "keyart-mr-card", 1536, 82),
    ("ui/UI-BADGE-SIX-CASE.png", "badge-six-case", 256, 90),
    ("ui/UI-MR-ACH.png", "icons-ach-mr", 512, 88),
    ("ui/UI-MR-ICONS-VEHICLE.png", "icons-mr-vehicle", 768, 88),
    ("ui/UI-MR-ICONS-CASES.png", "icons-mr-cases", 768, 88),
    ("ui/UI-MR-ICONS-ROUTE.png", "icons-mr-route", 768, 88),
    ("ui/UI-MR-ICONS-BRANCH.png", "icons-mr-branch", 768, 88),
    ("ui/UI-MR-MUSEUM-NETWORK.png", "artifact-medicine-road-clinic-network", 512, 88),
    ("ui/UI-MR-MUSEUM-LENS.png", "artifact-medicine-road-beacon-lens", 512, 88),
    ("ui/UI-MR-MUSEUM-TOKEN.png", "artifact-medicine-road-route-token", 512, 88),
    ("npcs/NPC-MR-PORTRAITS.png", "portraits-mr", 768, 88),
    ("enemies/luojian/ENM-LUO-PORTRAIT.png", "portrait-luojian", 384, 88),
    ("enemies/luojian/ENM-LUO-EXPRESSIONS.png", "expressions-luojian", 768, 88),
    ("heroes/mountain/HERO-MTN-OUTFIT-MR-PATROL.png", "outfit-mr-patrol-mountain", 384, 88),
    ("heroes/river/HERO-RIV-OUTFIT-MR-PATROL.png", "outfit-mr-patrol-river", 384, 88),
    ("heroes/wind/HERO-WND-OUTFIT-MR-PATROL.png", "outfit-mr-patrol-wind", 384, 88),
    ("heroes/fire/HERO-FIR-OUTFIT-MR-PATROL.png", "outfit-mr-patrol-fire", 384, 88),
    ("heroes/linlan/HERO-LIN-OUTFIT-MR-PATROL.png", "outfit-mr-patrol-lin-lan", 384, 88),
]


def tool(code: str) -> str:
    return "Google Flow" if code in FLOW else "Codex image generation"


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
    story = base / "story/medicineroad"
    prov = import_stage2.provenance
    missing: list[str] = []
    if want("stills"):
        for code, (start, end) in SCENES.items():
            for name, suffix in ((start, ""), (end, "-end")):
                if not (story / name).exists():
                    missing.append(name)
                    continue
                assets[f"story.medicine-road.{code}{suffix}"] = prov(
                    {"url": import_stage2.still(story / name, f"mr-{code}{suffix}")},
                    f"story/medicineroad/{name}",
                    tool=tool(f"{code}{suffix}"),
                )
        for code, name in STILLS.items():
            if not (story / name).exists():
                missing.append(name)
                continue
            assets[f"story.medicine-road.{code}"] = prov(
                {"url": import_stage2.still(story / name, f"mr-{code}")},
                f"story/medicineroad/{name}",
                tool=tool(code),
            )
        print("stills done")
    if want("f01"):
        # MR-7: the approved MR-F01 loop with its breeze (seamless at approval), and its v2
        # start still for reduced motion and video off.
        import import_stage5_media  # noqa: PLC0415  (title_clip)

        clip = story / "MR-F01-forest-switchbacks-title-loop-v1.mp4"
        still = story / "MR-F01-forest-switchbacks-title-loop-start-v2.png"
        if clip.exists() and still.exists():
            assets["cine.medicine-road.f01"] = prov(
                {"url": "media/cine/mr-f01-loop.mp4", "video": import_stage5_media.title_clip(clip, "mr-f01-loop")},
                f"story/medicineroad/{clip.name}",
                tool="Google Flow (Veo)",
                edits="960 px H.264 CRF 30, AAC 96 kbit/s (seamless at approval)",
            )
            assets["story.medicine-road.f01-start"] = prov(
                {"url": import_stage2.still(still, "mr-f01-start")}, f"story/medicineroad/{still.name}"
            )
        else:
            missing.append(clip.name)
    if want("backdrops"):
        folder = "environments/medicineroad"
        for area, stem0 in AREAS.items():
            for layer in LAYERS:
                stem = f"ENV-MR-{stem0}-{layer}"
                v2 = base / folder / f"{stem}_v2.png"
                p = v2 if v2.exists() else import_art.source(base, folder, stem)
                if p is None:
                    missing.append(stem)
                    continue
                entry = import_art.convert_layer(p, f"bg-mr-{area}-{layer.lower()}", False)
                assets[f"bg.medicineroad.{area}.{layer.lower()}"] = prov(entry, f"{folder}/{p.name}")
                print(f"bg.medicineroad.{area}.{layer.lower()}")
    if want("shell"):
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
            print(f"art/shell/{name}.webp {(out / f'{name}.webp').stat().st_size // 1024} KB")
        assets["story.medicine-road.keyart"] = prov(
            {"url": "art/shell/keyart-mr-card.webp"}, "ui/KEYART-MR-CARD.png"
        )
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(
        ["npx", "prettier", "--write", str(MANIFEST)],
        cwd=ROOT,
        check=False,
        shell=sys.platform == "win32",
    )
    if missing:
        print("missing:", ", ".join(missing))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
