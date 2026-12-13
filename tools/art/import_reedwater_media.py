#!/usr/bin/env python3
"""M33b: imports the approved No Escape at Reedwater stills, area backdrops and shell art.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_reedwater_media.py ../pictures/FightForPeace [--only=f01,stills,backdrops,shell]

What it does (APPROVED_VARIANTS.md "Use" files only; RW-TD02 start, RW-I02 and RW-I04 are v2):
  * stills: the start and end pictures of `cine.reedwater.toll-at-dawn` (TD01–TD04) and of
    `cine.reedwater.passage-restored` (PR01–PR04) as `story.reedwater.<code>` and
    `story.reedwater.<code>-end`; the five coda inserts (I01–I05), the three briefing backdrops
    (RW-BRIEF, RW-BRIEF-LIN, RW-BRIEF-DISPATCH), Cassian's entrance and the recovered records
    -> art/shell/rw-*.webp.
  * backdrops: the seven areas' far, mid, floor and fg layers (`ENV-RW-<AREA>-<LAYER>.png`,
    `ENV-RW-CRANEYARD-FLOOR_v2.png`) -> `bg.reedwater.<area>.<layer>`. The game maps every
    Reedwater arena and the M33 Lab rooms to an area (`REEDWATER_ROOM_AREA` in
    packages/platform/src/media/reedwater.ts).
  * shell: the Hub case card key art, the three Museum artifact renders (the Civic Passage
    Archive uses the recovered-records still) and the two achievement icon sheets.

  * f01 (M33c): the RW-F01 ferry-crossing loop with its sound (`cine.reedwater.f01`) and its
    start still (`story.reedwater.f01-start`).

The nine music files and stingers are built by tools/audio/build_reedwater_score.py.

Other manifest entries are kept. Requires Pillow.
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
    "td01": ("RW-TD01-ordinary-morning-start-v1.png", "RW-TD01-ordinary-morning-end-v1.png"),
    "td02": ("RW-TD02-the-toll-line-start-v2.png", "RW-TD02-the-toll-line-end-v1.png"),
    "td03": ("RW-TD03-the-escape-network-start-v1.png", "RW-TD03-the-escape-network-end-v1.png"),
    "td04": (
        "RW-TD04-authorization-reaches-lin-start-v1.png",
        "RW-TD04-authorization-reaches-lin-end-v1.png",
    ),
    "pr01": ("RW-PR01-live-custody-start-v1.png", "RW-PR01-live-custody-end-v1.png"),
    "pr02": ("RW-PR02-property-returned-start-v1.png", "RW-PR02-property-returned-end-v1.png"),
    "pr03": (
        "RW-PR03-the-barrier-comes-down-start-v1.png",
        "RW-PR03-the-barrier-comes-down-end-v1.png",
    ),
    "pr04": ("RW-PR04-passage-restored-start-v1.png", "RW-PR04-passage-restored-end-v1.png"),
}
STILLS = {
    "i01": "RW-I01-every-route-closed-v1.png",
    "i02": "RW-I02-a-route-was-used-v2.png",
    "i03": "RW-I03-safe-passage-for-all-v1.png",
    "i04": "RW-I04-the-right-to-passage-v2.png",
    "i05": "RW-I05-secure-every-line-v1.png",
    "brief": "RW-BRIEF-command-post-v1.png",
    "brief-lin": "RW-BRIEF-lin-at-the-map-v1.png",
    "brief-dispatch": "RW-BRIEF-dispatcher-v1.png",
    "cassian-entrance": "RW-CASSIAN-ENTRANCE-v1.png",
    "records": "RW-RECORDS-v1.png",
}

# Area id (REEDWATER_ROOM_AREA) -> environments/reedwater file prefix.
AREAS = {
    "market": "MARKET",
    "tolloffice": "TOLLOFFICE",
    "warehouse": "WAREHOUSE",
    "craneyard": "CRANEYARD",
    "linestore": "LINESTORE",
    "platform": "PLATFORM",
    "deck": "DECK",
}
LAYERS = ["FAR", "MID", "FLOOR", "FG"]

# Shell pictures: (source, output name, width, quality).
SHELL = [
    ("ui/KEYART-RW-CARD.png", "keyart-rw-card", 1536, 82),
    ("ui/UI-RW-MUSEUM-ARTIFACT-1.png", "artifact-cassians-toll-baton", 512, 88),
    ("ui/UI-RW-MUSEUM-ARTIFACT-2.png", "artifact-returned-permits", 512, 88),
    ("ui/UI-RW-MUSEUM-ARTIFACT-3.png", "artifact-emergency-mooring-line", 512, 88),
    # The Civic Passage Archive has no render of its own: the recovered records stand for it.
    ("story/reedwater/RW-RECORDS-v1.png", "artifact-reedwater-civic-passage-archive", 512, 88),
    ("ui/UI-RW-ACH-A.png", "icons-ach-rw-a", 768, 88),
    ("ui/UI-RW-ACH-B.png", "icons-ach-rw-b", 768, 88),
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
    story = base / "story/reedwater"
    prov = import_stage2.provenance
    missing: list[str] = []
    if want("stills"):
        for code, (start, end) in SCENES.items():
            for name, suffix in ((start, ""), (end, "-end")):
                if not (story / name).exists():
                    missing.append(name)
                    continue
                assets[f"story.reedwater.{code}{suffix}"] = prov(
                    {"url": import_stage2.still(story / name, f"rw-{code}{suffix}")},
                    f"story/reedwater/{name}",
                )
        for code, name in STILLS.items():
            if not (story / name).exists():
                missing.append(name)
                continue
            assets[f"story.reedwater.{code}"] = prov(
                {"url": import_stage2.still(story / name, f"rw-{code}")}, f"story/reedwater/{name}"
            )
        print("stills done")
    if want("backdrops"):
        folder = "environments/reedwater"
        for area, stem0 in AREAS.items():
            for layer in LAYERS:
                stem = f"ENV-RW-{stem0}-{layer}"
                v2 = base / folder / f"{stem}_v2.png"
                p = v2 if v2.exists() else import_art.source(base, folder, stem)
                if p is None:
                    missing.append(stem)
                    continue
                entry = import_art.convert_layer(p, f"bg-rw-{area}-{layer.lower()}", False)
                assets[f"bg.reedwater.{area}.{layer.lower()}"] = prov(entry, f"{folder}/{p.name}")
                print(f"bg.reedwater.{area}.{layer.lower()}")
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
        assets["story.reedwater.keyart"] = prov(
            {"url": "art/shell/keyart-rw-card.webp"}, "ui/KEYART-RW-CARD.png"
        )
    if want("f01"):
        # M33c (RW-6): the approved RW-F01 ferry-crossing loop with its water and reed sound
        # (seamless at approval), and its start still for reduced motion and video off.
        import import_stage5_media  # noqa: PLC0415  (title_clip)

        clip = story / "RW-F01-ferry-crossing-title-loop-v1.mp4"
        still = story / "RW-F01-ferry-crossing-title-loop-start-v1.png"
        if clip.exists() and still.exists():
            assets["cine.reedwater.f01"] = prov(
                {"url": "media/cine/rw-f01-loop.mp4", "video": import_stage5_media.title_clip(clip, "rw-f01-loop")},
                f"story/reedwater/{clip.name}",
                tool="Google Flow (Veo)",
                edits="960 px H.264 CRF 30, AAC 96 kbit/s (seamless at approval)",
            )
            assets["story.reedwater.f01-start"] = prov(
                {"url": import_stage2.still(still, "rw-f01-start")}, f"story/reedwater/{still.name}"
            )
        else:
            missing.append(clip.name)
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
